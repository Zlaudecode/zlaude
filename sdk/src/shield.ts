import type { Kind } from '../../lib/redact.ts'
import { find, type Mode } from './find.ts'

export type Settings = {
  mode?: Mode
  /** Words that are always hidden, like a project name. */
  hide?: string[]
  /** Words or kinds (like "AMOUNT") that are never hidden. */
  show?: string[]
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
type Obj = { [key: string]: Json }
const isObj = (value: unknown): value is Obj => typeof value === 'object' && value !== null && !Array.isArray(value)

/** A plain word, so it survives in code, in a path, in a URL and in a regular expression. */
export const LABEL = /ZLAUDE_[A-Z]+_\d+/g
const HALF_LABEL = /(?:Z|ZL|ZLA|ZLAU|ZLAUD|ZLAUDE|ZLAUDE_[A-Z]*|ZLAUDE_[A-Z]+_\d*)$/

export const NOTE =
  'Private values in this conversation are replaced with labels such as ZLAUDE_NAME_1 or ZLAUDE_SECRET_2 before you see them. ' +
  'Each label stands for one exact value. Use labels exactly as written, also in file paths, commands and edits: the real value is put back on the user\'s computer before anything runs. ' +
  'Do not guess what a label stands for, and do not treat it as a mistake in the code.'

/** Fields that steer the request. Everything that is not listed here is treated as text and hidden. */
const STRUCTURE = new Set([
  'type', 'id', 'role', 'model', 'name', 'tool_use_id', 'call_id', 'item_id', 'signature', 'encrypted_content', 'media_type', 'cache_control', 'metadata',
  'prompt_cache_key', 'prompt_cache_retention', 'include', 'service_tier', 'tool_choice', 'thinking', 'reasoning', 'output_config', 'anthropic_version', 'betas',
  'previous_response_id', 'status', 'phase', 'namespace', 'stop_reason', 'truncation', 'context_management', 'speed', 'detail', 'format', 'verbosity', 'tool_name', 'file_id', 'container',
])
const UNTOUCHED = new Set(['thinking', 'redacted_thinking'])

const STRING = /"(?:[^"\\]|\\.)*"/g
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const inJson = (value: string) => JSON.stringify(value).slice(1, -1)
const word = /[\p{L}\p{N}]/u

export class Shield {
  private readonly mode: Mode
  private readonly show: Set<string>
  private readonly labels = new Map<string, string>()
  private readonly values = new Map<string, string>()
  private readonly kinds = new Map<string, Kind>()
  private readonly counts = new Map<string, number>()
  /**
   * What each text became the first time it was sent. The whole conversation is
   * sent again on every turn, and it has to look the same each time: Claude
   * rejects its own earlier thinking if the text before it has changed.
   */
  private readonly sent = new Map<string, string>()
  private known: RegExp | null = null
  /** Images and files that went through as they are. They cannot be read here. */
  files = 0
  requests = 0

  constructor(settings: Settings = {}) {
    this.mode = settings.mode ?? 'code'
    this.show = new Set(settings.show ?? [])
    for (const value of settings.hide ?? []) this.learn(value, 'HIDDEN')
  }

  /** How many different values have been hidden, by kind. */
  get hidden(): Record<string, number> {
    const out: Record<string, number> = {}
    for (const label of this.used) {
      const kind = this.kinds.get(this.values.get(label) as string) as string
      out[kind] = (out[kind] ?? 0) + 1
    }
    return out
  }
  private readonly used = new Set<string>()

  /** From now on this exact value is hidden wherever it shows up. */
  learn(value: string, kind: Kind): void {
    if (value.trim().length < 2 || this.labels.has(value) || this.show.has(value) || this.show.has(kind)) return
    const n = (this.counts.get(kind) ?? 0) + 1
    this.counts.set(kind, n)
    const label = `ZLAUDE_${kind}_${n}`
    this.labels.set(value, label)
    this.values.set(label, value)
    this.kinds.set(value, kind)
    this.known = null
  }

  /** A file can hold a label of its own, like the ones in our tests. It must never turn into someone's name. */
  private reserve(text: string): void {
    for (const label of text.match(LABEL) ?? []) {
      if (this.values.has(label)) continue
      const at = label.lastIndexOf('_')
      const kind = label.slice(7, at)
      const n = Number(label.slice(at + 1))
      if (n < 1_000_000) this.counts.set(kind, Math.max(this.counts.get(kind) ?? 0, n))
    }
  }

  private study(text: string): void {
    if (this.sent.has(text)) return
    this.reserve(text)
    for (const span of find(text, this.mode)) this.learn(text.slice(span.start, span.end), span.kind)
  }

  private pattern(): RegExp | null {
    if (this.known || this.labels.size === 0) return this.known
    const all = [...this.labels.keys()].sort((a, b) => b.length - a.length)
    const parts = all.map((value) => {
      // Half a word is not the name, but a key is a key wherever it stands.
      const loose = this.kinds.get(value) === 'SECRET'
      const head = !loose && word.test(value[0]) ? '(?<![\\p{L}\\p{N}])' : ''
      const tail = !loose && word.test(value[value.length - 1]) ? '(?![\\p{L}\\p{N}])' : ''
      return head + escape(value) + tail
    })
    this.known = new RegExp(parts.join('|'), 'gu')
    return this.known
  }

  private swap(text: string): string {
    const before = this.sent.get(text)
    if (before !== undefined) return before
    const pattern = this.pattern()
    const out = pattern
      ? text.replace(pattern, (value) => {
          const label = this.labels.get(value) as string
          this.used.add(label)
          return label
        })
      : text
    this.sent.set(text, out)
    return out
  }

  mask(text: string): string {
    this.study(text)
    return this.swap(text)
  }

  /** For headers and ids. Hides what is already known, and does not look for more. */
  tag(text: string): string {
    const pattern = this.pattern()
    if (!pattern) return text
    const swap = (part: string) => part.replace(pattern, (value) => this.labels.get(value) as string)
    if (!/^\s*[[{]/.test(text)) return swap(text)
    // Codex packs a piece of JSON in a header, with letters like ø written as codes.
    return text.replace(STRING, (literal) => this.quoted(literal, swap)).replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
  }

  restore(text: string, json = false): string {
    return text.replace(LABEL, (label) => {
      const value = this.values.get(label)
      return value === undefined ? label : json ? inJson(value) : value
    })
  }

  // ───────────────────────── requests ─────────────────────────

  /** Goes through a request and hands every text in it to `each`. */
  private walk(value: Json, each: (text: string) => string, free: boolean): Json {
    if (typeof value === 'string') return /^data:[\w/+.-]+;base64,/.test(value) ? (this.files++, value) : each(value)
    if (Array.isArray(value)) return value.map((item) => this.walk(item, each, free))
    if (!isObj(value)) return value
    if (!free && typeof value.type === 'string') {
      if (UNTOUCHED.has(value.type)) return value
      if (value.type === 'base64' && typeof value.data === 'string') {
        this.files++
        return value
      }
    }
    const out: Obj = {}
    for (const [key, item] of Object.entries(value)) {
      if (free) out[each(key)] = this.walk(item, each, true)
      else if (STRUCTURE.has(key)) out[key] = item
      // Ids that must stay as they are, next to a folder that must not.
      else if (key === 'client_metadata' && isObj(item)) out[key] = Object.fromEntries(Object.entries(item).map(([k, v]) => [k, typeof v === 'string' ? this.tag(v) : v]))
      else if (key === 'tools') out[key] = this.tools(item, each)
      // What the agent asked a tool to do is free text all the way down, also a field called "name".
      else if (key === 'input' && isObj(item)) out[key] = this.walk(item, each, true)
      else if (key === 'arguments' && typeof item === 'string') out[key] = item.replace(STRING, (quoted) => this.quoted(quoted, each))
      else out[key] = this.walk(item, each, false)
    }
    return out
  }

  private quoted(literal: string, each: (text: string) => string): string {
    let text: string
    try {
      text = JSON.parse(literal)
    } catch {
      return each(literal)
    }
    const out = each(text)
    return out === text ? literal : JSON.stringify(out)
  }

  /** The descriptions can hold a home folder. The names and schemas have to stay as they are. */
  private tools(value: Json, each: (text: string) => string): Json {
    if (Array.isArray(value)) return value.map((item) => this.tools(item, each))
    if (!isObj(value)) return value
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'description' && typeof item === 'string' ? each(item) : typeof item === 'object' ? this.tools(item, each) : item]))
  }

  /** Hides everything private in a request in Anthropic's or OpenAI's format. */
  maskBody(body: unknown): Obj {
    if (!isObj(body)) throw new Error('The request is not a JSON object.')
    // First all texts are read, so a name found in the last one is also hidden in the first.
    const files = this.files
    this.walk(body, (text) => (this.study(text), text), false)
    this.files = files
    const out = this.walk(body, (text) => this.swap(text), false) as Obj
    this.requests++
    return this.explain(out)
  }

  /** Tells the model what a label is. It is there from the first message, so the start never changes. */
  private explain(body: Obj): Obj {
    if (Array.isArray(body.messages)) {
      if (Array.isArray(body.system)) return { ...body, system: [...body.system, { type: 'text', text: NOTE }] }
      if (typeof body.system === 'string') return { ...body, system: `${body.system}\n\n${NOTE}` }
      const first = body.messages[0]
      // OpenAI's older format has its instructions in the list.
      if (isObj(first) && (first.role === 'system' || first.role === 'developer')) return { ...body, messages: [first, { role: first.role, content: NOTE }, ...body.messages.slice(1)] }
      return { ...body, system: NOTE }
    }
    if (Array.isArray(body.input)) return { ...body, input: [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: NOTE }] }, ...body.input] }
    return body
  }

  // ───────────────────────── answers ─────────────────────────

  /** Remembers the model's own words, so they go back exactly as it wrote them. */
  private remember(original: Json): void {
    if (typeof original === 'string') {
      const shown = this.restore(original)
      if (!this.sent.has(shown)) this.sent.set(shown, original)
    } else if (Array.isArray(original)) original.forEach((item) => this.remember(item))
    else if (isObj(original)) Object.values(original).forEach((item) => this.remember(item))
  }
  private rememberJson(text: string): void {
    try {
      this.remember(JSON.parse(text))
    } catch {
      // Not finished, or not JSON. Then it is read again like any other text.
    }
  }

  /** Puts the real values back in an answer that came in one piece. */
  restoreBody(value: Json): Json {
    if (typeof value === 'string') {
      this.remember(value)
      return this.restore(value)
    }
    if (Array.isArray(value)) return value.map((item) => this.restoreBody(item))
    if (!isObj(value) || (typeof value.type === 'string' && UNTOUCHED.has(value.type))) return value
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => {
        if (key === 'encrypted_content' || key === 'signature') return [key, item]
        if (key !== 'arguments' || typeof item !== 'string') return [key, this.restoreBody(item)]
        this.rememberJson(item)
        return [key, this.restore(item, true)]
      }),
    )
  }

  /** Puts the real values back while the answer streams in, one server-sent event at a time. */
  stream(): TransformStream<Uint8Array, Uint8Array> {
    const decoder = new TextDecoder()
    const encoder = new TextEncoder()
    let buffer = ''
    const parts = new Map<string, { held: string; all: string; json: boolean; event: Obj }>()

    const line = (event: Obj, named: boolean) => `${named ? `event: ${event.type}\n` : ''}data: ${JSON.stringify(event)}\n\n`
    const push = (key: string, text: string, json: boolean, event: Obj): string => {
      const part = parts.get(key) ?? { held: '', all: '', json, event }
      part.held += text
      part.all += text
      part.event = event
      const wait = part.held.match(HALF_LABEL)?.[0].length ?? 0
      const ready = part.held.slice(0, part.held.length - wait)
      part.held = part.held.slice(ready.length)
      parts.set(key, part)
      return this.restore(ready, json)
    }
    /** What was held back, in case it was not a label after all. */
    const finish = (key: string): { rest: string; event: Obj } | null => {
      const part = parts.get(key)
      if (!part) return null
      parts.delete(key)
      if (part.json) this.rememberJson(part.all)
      else this.remember(part.all)
      return part.held ? { rest: this.restore(part.held, part.json), event: part.event } : null
    }

    const handle = (raw: string, gap: string): string => {
      const data = raw.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n')
      if (!data || data === '[DONE]') return raw + gap
      let event: Json
      try {
        event = JSON.parse(data)
      } catch {
        return raw + gap
      }
      if (!isObj(event)) return raw + gap
      const named = /^event:/m.test(raw)
      const type = typeof event.type === 'string' ? event.type : ''

      // Anthropic
      if (type === 'content_block_delta' && isObj(event.delta)) {
        const field = event.delta.type === 'text_delta' ? 'text' : event.delta.type === 'input_json_delta' ? 'partial_json' : ''
        if (!field || typeof event.delta[field] !== 'string') return raw + gap
        const text = push(`a${event.index}`, event.delta[field], field === 'partial_json', event)
        return text ? line({ ...event, delta: { ...event.delta, [field]: text } }, named) : ''
      }
      if (type === 'content_block_stop') {
        const last = finish(`a${event.index}`)
        if (!last) return raw + gap
        const delta = last.event.delta as Obj
        return line({ ...last.event, delta: { ...delta, [delta.type === 'text_delta' ? 'text' : 'partial_json']: last.rest } }, named) + raw + gap
      }

      // OpenAI, Responses
      if (type.startsWith('response.')) {
        const key = `o${type.replace(/\.(?:delta|done)$/, '')}|${event.item_id}|${event.content_index ?? event.summary_index ?? ''}`
        if (type.endsWith('.delta') && typeof event.delta === 'string') {
          const text = push(key, event.delta, type.includes('function_call_arguments'), event)
          return text ? line({ ...event, delta: text }, named) : ''
        }
        const last = type.endsWith('.done') ? finish(key) : null
        return (last ? line({ ...last.event, delta: last.rest }, named) : '') + line(this.restoreBody(event) as Obj, named)
      }

      // OpenAI, Chat Completions
      if (Array.isArray(event.choices)) {
        let extra = ''
        const base = event
        const choices = event.choices.map((choice) => {
          if (!isObj(choice) || !isObj(choice.delta)) return choice
          const at = String(choice.index)
          const delta: Obj = { ...choice.delta }
          if (typeof delta.content === 'string') delta.content = push(`c${at}`, delta.content, false, {})
          if (Array.isArray(delta.tool_calls)) {
            delta.tool_calls = delta.tool_calls.map((call) =>
              isObj(call) && isObj(call.function) && typeof call.function.arguments === 'string'
                ? { ...call, function: { ...call.function, arguments: push(`c${at}|${call.index}`, call.function.arguments, true, {}) } }
                : call,
            )
          }
          if (choice.finish_reason) {
            for (const name of [...parts.keys()].filter((k) => k === `c${at}` || k.startsWith(`c${at}|`))) {
              const last = finish(name)
              if (!last) continue
              const tool = name.split('|')[1]
              const rest: Obj = tool === undefined ? { content: last.rest } : { tool_calls: [{ index: Number(tool), function: { arguments: last.rest } }] }
              extra += line({ ...base, choices: [{ index: choice.index, delta: rest, finish_reason: null }] }, named)
            }
          }
          return { ...choice, delta }
        })
        return extra + line({ ...event, choices }, named)
      }
      return raw + gap
    }

    return new TransformStream({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true })
        let out = ''
        for (let end = buffer.match(/\r?\n\r?\n/); end?.index !== undefined; end = buffer.match(/\r?\n\r?\n/)) {
          const raw = buffer.slice(0, end.index)
          buffer = buffer.slice(end.index + end[0].length)
          out += handle(raw, end[0])
        }
        if (out) controller.enqueue(encoder.encode(out))
      },
      flush(controller) {
        buffer += decoder.decode()
        if (buffer) controller.enqueue(encoder.encode(handle(buffer, '')))
      },
    })
  }
}
