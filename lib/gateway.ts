import { detect, doubts, holdPartial, LABEL, overrideKey, pieces, Vault, type Doubt, type Kind, type Overrides } from './redact.ts'

/**
 * The thinking part of the API: reads a request in Anthropic's or OpenAI's
 * format, takes out what says who people are, and puts it back in the answer.
 * No network and no storage in here, so all of it can be tested.
 */

export class ApiError extends Error {
  status: number
  code: string
  headers: Record<string, string>
  extra: Record<string, unknown>
  constructor(status: number, code: string, message: string, headers: Record<string, string> = {}, extra: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.headers = headers
    this.extra = extra
  }
}

const bad = (message: string) => new ApiError(400, 'invalid_request', message)

export const MAX_INPUT_CHARS = 24_000
export const MAX_OUTPUT_TOKENS = 1_500
const MAX_TURNS = 100

export type Turn = { role: 'user' | 'assistant'; content: string }
export type Options = { privacy: 'mask' | 'strict' | 'off'; hide: string[]; show: string[]; unsure?: 'tell' | 'hide' }
export type Ask = { system: string; turns: Turn[]; maxTokens: number; stream: boolean; streamUsage: boolean; options: Options }

const KINDS = new Set<string>([
  'NAME', 'AMOUNT', 'WALLET', 'SECRET', 'EMAIL', 'PHONE', 'LINK', 'HANDLE', 'ADDRESS', 'DATE', 'ID', 'PLACE', 'COMPANY',
])

type Json = Record<string, unknown>
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)

function words(value: unknown, name: string): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > 50 || !value.every((w) => typeof w === 'string' && w.trim().length > 1 && w.length <= 100)) {
    throw bad(`zlaude.${name} must be a list of up to 50 texts, each 2 to 100 characters.`)
  }
  return value.map((w: string) => w.trim())
}

export function readOptions(value: unknown): Options {
  if (value === undefined) return { privacy: 'mask', hide: [], show: [] }
  if (!isObject(value)) throw bad('zlaude must be an object.')
  const unknown = Object.keys(value).find((key) => !['privacy', 'hide', 'show', 'unsure'].includes(key))
  // A typo here could mean that something is not hidden, so it is an error and not ignored.
  if (unknown) throw bad(`zlaude.${unknown.slice(0, 40)} does not exist. Use privacy, hide, show or unsure.`)
  const privacy = value.privacy ?? 'mask'
  if (privacy !== 'mask' && privacy !== 'strict' && privacy !== 'off') throw bad('zlaude.privacy must be "mask", "strict" or "off".')
  const unsure = value.unsure ?? 'tell'
  if (unsure !== 'tell' && unsure !== 'hide') throw bad('zlaude.unsure must be "tell" or "hide".')
  if (privacy === 'off' && unsure === 'hide') throw bad('zlaude.unsure cannot be "hide" when privacy is "off".')
  return { privacy, hide: words(value.hide, 'hide'), show: words(value.show, 'show'), unsure }
}

/** Plain text, or a list of text blocks. Anything else would reach Claude unmasked or get lost, so it is refused. */
function readText(value: unknown, where: string): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value
      .map((block) => {
        if (isObject(block) && block.type === 'text' && typeof block.text === 'string') return block.text
        throw bad(`${where} can only hold text. Images, files and tools are not supported.`)
      })
      .join('\n')
  }
  throw bad(`${where} must be text.`)
}

export function readAsk(value: unknown, format: 'anthropic' | 'openai'): Ask {
  if (!isObject(value)) throw bad('The body must be a JSON object.')
  for (const key of ['tools', 'functions'] as const) {
    if (Array.isArray(value[key]) && value[key].length > 0) throw bad('Tools are not supported yet. Send text only.')
  }
  if (isObject(value.thinking) && value.thinking.type !== 'disabled') throw bad('Thinking is not supported.')
  if (typeof value.n === 'number' && value.n > 1) throw bad('n must be 1.')
  if (!Array.isArray(value.messages) || value.messages.length === 0) throw bad('messages must be a list with at least one message.')
  if (value.messages.length > MAX_TURNS) throw bad(`messages can hold at most ${MAX_TURNS} messages.`)

  const system: string[] = []
  if (format === 'anthropic' && value.system !== undefined) system.push(readText(value.system, 'system'))
  const turns: Turn[] = []
  value.messages.forEach((message: unknown, i) => {
    const where = `messages[${i}]`
    if (!isObject(message)) throw bad(`${where} must be an object.`)
    const content = readText(message.content, `${where}.content`)
    if (format === 'openai' && (message.role === 'system' || message.role === 'developer')) {
      system.push(content)
      return
    }
    if (message.role !== 'user' && message.role !== 'assistant') throw bad(`${where}.role must be "user" or "assistant".`)
    if (!content.trim()) throw bad(`${where}.content is empty.`)
    const last = turns.at(-1)
    if (last?.role === message.role) last.content += `\n\n${content}`
    else turns.push({ role: message.role, content })
  })
  if (turns[0]?.role !== 'user') throw bad('The first message must be from the user.')
  if (turns.at(-1)?.role !== 'user') throw bad('The last message must be from the user.')

  const size = system.join('\n\n').length + turns.reduce((sum, t) => sum + t.content.length, 0)
  if (size > MAX_INPUT_CHARS) {
    throw new ApiError(413, 'too_long', `That is ${size} characters. The most is ${MAX_INPUT_CHARS}, with system and history counted.`)
  }

  const wanted = value.max_tokens ?? value.max_completion_tokens ?? MAX_OUTPUT_TOKENS
  if (typeof wanted !== 'number' || !Number.isInteger(wanted) || wanted < 1) throw bad('max_tokens must be a whole number above 0.')
  return {
    system: system.join('\n\n'),
    turns,
    maxTokens: Math.min(wanted, MAX_OUTPUT_TOKENS),
    stream: value.stream === true,
    streamUsage: isObject(value.stream_options) && value.stream_options.include_usage === true,
    options: readOptions(value.zlaude),
  }
}

export type Concealed = {
  system: string
  turns: Turn[]
  /** How many different values were hidden, by kind. */
  hidden: Partial<Record<Kind, number>>
  labels: Record<string, string>
  /** What went through, but could point to someone. Can be sent back in `hide`. */
  unsure: string[]
  /** True when Claude needs to be told what a label is. */
  hasLabels: boolean
  restore: (text: string) => string
}

const DOUBT_KIND: Partial<Record<Doubt['why'], Kind>> = { place: 'PLACE', work: 'COMPANY', date: 'DATE', word: 'NAME' }

/** Each value once, and only what `hide` accepts, so the list can be sent straight back. */
function stillUnsure(list: Doubt[], hidden: Set<string>): string[] {
  const out = new Map<string, string>()
  for (const { text } of list) {
    const key = overrideKey(text)
    if (text.length > 1 && text.length <= 100 && !hidden.has(key) && !out.has(key)) out.set(key, text)
  }
  return [...out.values()].slice(0, 20)
}

/** Swaps every value for a label. The same value gets the same label in the whole conversation. */
export function conceal(system: string, turns: Turn[], options: Options): Concealed {
  const texts = [system, ...turns.map((t) => t.content)]
  const literal = texts.some((text) => text.search(LABEL) !== -1)
  if (options.privacy === 'off') return { system, turns, hidden: {}, labels: {}, unsure: [], hasLabels: literal, restore: (text) => text }

  const showKinds = new Set(options.show.filter((word) => KINDS.has(word)))
  const rulesFor = (text: string): Overrides => {
    const rules: Overrides = Object.create(null)
    if (showKinds.size > 0) {
      for (const span of detect(text)) if (showKinds.has(span.kind)) rules[overrideKey(text.slice(span.start, span.end))] = false
    }
    for (const word of options.show) if (!showKinds.has(word)) rules[overrideKey(word)] = false
    // Hide is last, so it wins when a word is in both lists.
    for (const word of options.hide) rules[overrideKey(word)] = true
    return rules
  }
  const rules = texts.map(rulesFor)
  // Only what people wrote. An app's own instructions can say "nurse" without being about anyone.
  const doubted = texts.map((text, i) =>
    i > 0 && turns[i - 1].role === 'user'
      ? doubts(text, rules[i], options.unsure === 'hide' ? Infinity : 6).filter((d) => !showKinds.has(DOUBT_KIND[d.why] ?? ''))
      : [],
  )
  if (options.unsure === 'hide') doubted.forEach((list, i) => list.forEach((d) => (rules[i][overrideKey(d.text)] = true)))
  const found = texts.map((text, i) => pieces(text, rules[i]).filter((p) => p.kind))

  if (options.privacy === 'strict') {
    const leaks = found.flatMap((list, i) =>
      list.map((p) => ({ kind: p.kind, in: i === 0 ? 'system' : `turn ${i}`, start: p.start, end: p.start + p.text.length })),
    )
    if (leaks.length > 0) {
      const kinds = [...new Set(leaks.map((l) => l.kind))].join(', ')
      throw new ApiError(422, 'personal_data', `Not sent. This still holds personal details: ${kinds}. Nothing was used up.`, {}, { found: leaks.slice(0, 50) })
    }
    return { system, turns, hidden: {}, labels: {}, unsure: stillUnsure(doubted.flat(), new Set()), hasLabels: literal, restore: (text) => text }
  }

  const vault = new Vault()
  // Someone can write "[NAME_1]" themselves. It must never turn into another person's name.
  texts.forEach((text) => vault.reserve(text))
  const known = new Map<string, string>()
  for (const list of found) {
    for (const p of list) {
      vault.label(p.text, p.kind as Kind)
      known.set(p.text, overrideKey(p.text))
    }
  }

  const masked = texts.map((text, i) => {
    // A name that was only recognised in one message is hidden in all the others too.
    const all = rules[i]
    for (const [value, key] of known) if (all[key] === undefined && text.includes(value)) all[key] = true
    return vault.mask(text, all)
  })

  const used = new Set(masked.flatMap((text) => text.match(LABEL) ?? []))
  const inTurns = new Set(masked.slice(1).flatMap((text) => text.match(LABEL) ?? []))
  const hidden: Partial<Record<Kind, number>> = {}
  const labels: Record<string, string> = {}
  const sealed = new Set<string>()
  for (const label of used) {
    const value = vault.value(label)
    if (value === undefined) continue
    const kind = label.slice(1, label.lastIndexOf('_')) as Kind
    hidden[kind] = (hidden[kind] ?? 0) + 1
    labels[label] = value
    // A key in the app's own instructions must not come out just because a visitor asks for its label.
    if (kind === 'SECRET' && !inTurns.has(label)) sealed.add(label)
  }
  return {
    system: masked[0],
    turns: turns.map((t, i) => ({ role: t.role, content: masked[i + 1] })),
    hidden,
    labels,
    unsure: options.unsure === 'hide' ? [] : stillUnsure(doubted.flat(), new Set(known.values())),
    hasLabels: used.size > 0,
    restore: (text) =>
      text.replace(LABEL, (label) => {
        const value = sealed.has(label) ? undefined : vault.value(label)
        if (value !== undefined) return value
        // Claude sometimes makes up a label, like a name to sign with. "[name]" is a blank to fill in, "[NAME_2]" is a riddle.
        return used.has(label) && !sealed.has(label) ? label : `[${label.slice(1, label.lastIndexOf('_')).toLowerCase()}]`
      }),
  }
}

/** Lets through about as much text as was asked for. Four characters is a normal length for a token. */
export function limiter(maxTokens: number) {
  let room = maxTokens * 4
  return (text: string): { text: string; full: boolean } => {
    const part = text.slice(0, Math.max(0, room))
    room -= text.length
    return { text: part, full: room < 0 }
  }
}

/** Puts values back while the answer arrives in small pieces. A label that is only half here waits for the rest. */
export function restorer(restore: (text: string) => string) {
  let held = ''
  return {
    push(text: string): string {
      held += text
      const ready = holdPartial(held)
      held = held.slice(ready.length)
      return restore(ready)
    },
    end(): string {
      const rest = restore(held)
      held = ''
      return rest
    },
  }
}
