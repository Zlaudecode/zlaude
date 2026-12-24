import 'server-only'
import { newestGeneration, openKey, type ApiKey } from './apiKey'
import { ApiError, conceal, limiter, restorer, type Ask, type Concealed } from './gateway'
import { messagesFor } from './holders'
import { LABEL_RULES, streamClaude, type Seen } from './relay'
import { API_PER_MINUTE, MIN_COINS, msUntilTomorrow, today } from './limits'
import { API_POOL, chatReady, returnToPool, takeFromPool } from './pool'
import { add } from './store'

/** Who is calling, what it may cost, and the call to Claude. Texts are never stored or logged. */

export type Caller = ApiKey & { limit: number }

const NO_STORE = { 'cache-control': 'no-store' }
/** The SDKs try again by themselves. That is no use when the answer is "tomorrow". */
const NO_RETRY = { 'x-should-retry': 'false' }
const untilTomorrow = () => ({ 'retry-after': String(Math.ceil(msUntilTomorrow() / 1000)), ...NO_RETRY })

/** One error format that both Anthropic's and OpenAI's packages can read. */
export function failure(error: unknown): Response {
  const known = error instanceof ApiError ? error : new ApiError(500, 'server', 'Something went wrong on our side. Try again.')
  if (!(error instanceof ApiError)) console.error('api failed:', error instanceof Error ? error.name : 'unknown')
  return Response.json(
    { type: 'error', error: { type: known.code, code: known.code, message: known.message, ...known.extra } },
    { status: known.status, headers: { ...NO_STORE, ...known.headers } },
  )
}

const MAX_BODY = 200_000
/** Claude thinks before it writes, and that counts as output. The app's own limit is only about the answer. */
const THINKING_ROOM = 1_000

export async function readBody(request: Request): Promise<unknown> {
  const tooBig = new ApiError(413, 'too_long', 'The request is too big.')
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) throw tooBig
  const text = await request.text()
  if (text.length > MAX_BODY) throw tooBig
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError(400, 'invalid_request', 'The body is not valid JSON.')
  }
}

// Checked again every few minutes, so a key stops soon after the coins are sold.
const balances = new Map<string, { limit: number; until: number }>()

async function limitFor(wallet: string): Promise<number> {
  const saved = balances.get(wallet)
  if (saved && saved.until > Date.now()) return saved.limit
  let limit: number
  try {
    limit = await messagesFor(wallet)
  } catch {
    throw new ApiError(503, 'balance', 'Your balance could not be read right now. Try again in a moment.', { 'retry-after': '5' })
  }
  if (balances.size > 5_000) balances.clear()
  balances.set(wallet, { limit, until: Date.now() + (limit > 0 ? 180_000 : 15_000) })
  return limit
}

export async function identify(request: Request, action: 'ask' | 'free'): Promise<Caller> {
  if (!chatReady) throw new ApiError(503, 'closed', 'Zlaude is not open right now.', NO_RETRY)
  const given = request.headers.get('x-api-key') ?? request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (!given) throw new ApiError(401, 'authentication_error', 'No API key. Make one on zlaude.fun/api and send it as x-api-key.')
  const key = openKey(given.trim())
  if (!key) throw new ApiError(401, 'authentication_error', 'That API key is not valid. It can be mistyped or too old.')

  const perMinute = action === 'ask' ? API_PER_MINUTE : API_PER_MINUTE * 6
  const [newest, calls, limit] = await Promise.all([
    newestGeneration(key.owner),
    add(`rate:${action}:${key.owner}:${key.generation}:${Math.floor(Date.now() / 60_000)}`, 1),
    limitFor(key.wallet),
  ])
  if (newest !== key.generation) throw new ApiError(401, 'authentication_error', 'That API key was replaced by a newer one.')
  if (calls > perMinute) {
    const wait = 60 - (Math.floor(Date.now() / 1000) % 60)
    throw new ApiError(429, 'rate_limit', `At most ${perMinute} calls a minute. Wait ${wait} seconds.`, { 'retry-after': String(wait) })
  }
  if (limit === 0) {
    throw new ApiError(403, 'not_a_holder', `The wallet behind this key holds less than ${MIN_COINS.toLocaleString('en-US')} $ZLAUDE.`)
  }
  return { ...key, limit }
}

export const usedKey = (owner: string) => `api:${today()}:${owner}`
export const apiPoolKey = () => `apipool:${today()}`

const REFUNDS_PER_DAY = 20

/** Counts first and gives back what goes over, so calls at the same moment cannot slip past the limit together. */
async function charge(caller: Caller): Promise<{ left: number; refund: () => Promise<boolean> }> {
  const mine = usedKey(caller.owner)
  const shared = apiPoolKey()
  const used = await add(mine, 1)
  if (used > caller.limit) {
    await add(mine, -1)
    throw new ApiError(429, 'daily_limit', `You have used all ${caller.limit} calls for today. New ones at midnight UTC.`, untilTomorrow())
  }
  const empty = () => new ApiError(429, 'pool_empty', "Today's shared pool for the API is empty. It fills up at midnight UTC.", untilTomorrow())
  if ((await add(shared, 1)) > API_POOL) {
    await Promise.all([add(mine, -1), add(shared, -1)])
    throw empty()
  }
  if (!(await takeFromPool())) {
    await Promise.all([add(mine, -1), add(shared, -1)])
    throw empty()
  }
  return {
    left: caller.limit - used,
    refund: async () => {
      // Someone who finds a way to make Claude fail on purpose should not get free tries all day.
      if ((await add(`refunds:${today()}:${caller.owner}`, 1).catch(() => 0)) > REFUNDS_PER_DAY) return false
      await Promise.all([add(mine, -1), add(shared, -1), returnToPool()]).catch(() => {})
      return true
    },
  }
}

export type Reply = {
  concealed: Concealed
  /** What Claude was given in the newest message, so an app can check it. */
  receipt: { hidden: Concealed['hidden']; unsure: string[]; sent: string; left_today: number }
  headers: Record<string, string>
  seen: Seen
  text: AsyncGenerator<string>
}

/** Hides, counts and asks. Comes back when the first words are here, so a failure can still be a real error. */
export async function askClaude(request: Request, caller: Caller, ask: Ask): Promise<Reply> {
  // Before the count: a request that is refused for its content costs nothing.
  const concealed = conceal(ask.system, ask.turns, ask.options)
  const { left, refund } = await charge(caller)

  const seen: Seen = { stopReason: '', inputTokens: 0, outputTokens: 0 }
  const system = [concealed.hasLabels ? LABEL_RULES : '', concealed.system].filter(Boolean).join('\n\n')
  const source = streamClaude(concealed.turns, AbortSignal.any([request.signal, AbortSignal.timeout(110_000)]), {
    system,
    maxTokens: ask.maxTokens + THINKING_ROOM,
    effort: 'low',
    seen,
  })
  let first: IteratorResult<string>
  try {
    first = await source.next()
    // Claude can finish without a word, for example when it refuses. That is an answer, and it is paid for.
    if (first.done && !seen.stopReason) throw new Error('empty answer')
  } catch (error) {
    // Hanging up early still costs us a call, so only a real failure is given back.
    const free = !request.signal.aborted && (await refund())
    console.error('claude failed:', error instanceof Error ? error.message : 'unknown')
    throw new ApiError(502, 'upstream', `Claude did not answer. ${free ? 'This call was not counted, try' : 'Try'} again.`)
  }

  async function* text() {
    if (first.done) return
    try {
      const back = restorer(concealed.restore)
      const cut = limiter(ask.maxTokens)
      let next: IteratorResult<string> = first
      while (!next.done) {
        const { text: part, full } = cut(next.value)
        const ready = back.push(part)
        if (ready) yield ready
        if (full) {
          seen.stopReason = 'max_tokens'
          // We hung up before Claude could say how much it was.
          seen.outputTokens = Math.max(seen.outputTokens, ask.maxTokens)
          break
        }
        next = await source.next()
      }
      const rest = back.end()
      if (rest) yield rest
    } finally {
      await source.return(undefined)
    }
  }

  const hidden = concealed.hidden
  return {
    concealed,
    receipt: { hidden, unsure: concealed.unsure, sent: concealed.turns.at(-1)?.content ?? '', left_today: left },
    headers: {
      ...NO_STORE,
      'zlaude-left': String(left),
      'zlaude-hidden': Object.entries(hidden).map(([kind, n]) => `${kind}=${n}`).join(',') || 'none',
    },
    seen,
    text: text(),
  }
}

export async function collect(text: AsyncGenerator<string>): Promise<string> {
  let all = ''
  try {
    for await (const part of text) all += part
  } catch {
    throw new ApiError(502, 'upstream', 'The connection to Claude dropped before the answer was done.')
  }
  return all
}

/** Server-sent events from a generator of ready-made lines. */
export function events(lines: AsyncGenerator<string>, headers: Record<string, string>): Response {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await lines.next()
      if (done) controller.close()
      else controller.enqueue(encoder.encode(value))
    },
    async cancel() {
      await lines.return(undefined)
    },
  })
  return new Response(body, { headers: { ...headers, 'content-type': 'text/event-stream; charset=utf-8', 'x-accel-buffering': 'no' } })
}
