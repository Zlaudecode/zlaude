import { streamClaude, type ChatMessage, type Seen } from '@/lib/relay'
import { MAX_HISTORY_CHARS, MAX_MESSAGE_CHARS } from '@/lib/limits'
import { checkPass } from '@/lib/passServer'
import { chatReady, returnToPool, takeFromPool } from '@/lib/pool'
import { claimOnce, release } from '@/lib/store'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

const fail = (error: string, status: number, code: string) => Response.json({ error, code }, { status })

type Body = { pass?: { message?: unknown; signature?: unknown }; messages?: unknown }

function readMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 60) return null
  let total = 0
  for (const [i, m] of value.entries()) {
    if (!m || typeof m.content !== 'string' || !m.content.trim()) return null
    if (m.role !== (i % 2 === 0 ? 'user' : 'assistant')) return null
    total += m.content.length
  }
  const last = value[value.length - 1]
  if (last.role !== 'user' || last.content.length > MAX_MESSAGE_CHARS * 1.5 || total > MAX_HISTORY_CHARS * 1.5) return null
  return value.map((m) => ({ role: m.role, content: m.content }))
}

/**
 * One pass in, one answer out. Nothing about the message is stored or logged
 * here, only the fact that the pass is spent.
 */
export async function POST(request: Request) {
  if (!chatReady) return fail('The chat is not open yet.', 503, 'closed')

  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return fail('Bad request.', 400, 'bad')
  }
  const messages = readMessages(body.messages)
  const { message, signature } = body.pass ?? {}
  if (!messages || typeof message !== 'string' || typeof signature !== 'string') return fail('Bad request.', 400, 'bad')

  const id = await checkPass({ message, signature })
  if (!id) return fail('That pass is not valid today.', 401, 'pass')

  const spentKey = `spent:${id}`
  try {
    if (!(await claimOnce(spentKey))) return fail('That pass is already used.', 401, 'pass')
    if (!(await takeFromPool())) {
      await release(spentKey)
      return fail("Today's pool is empty. It fills up again at midnight UTC.", 429, 'pool')
    }
  } catch {
    return fail('Something went wrong on our side. Try again.', 500, 'server')
  }

  // The visitor gets the pass back when Claude never answered.
  const refund = () => Promise.all([release(spentKey), returnToPool()]).catch(() => {})

  const seen: Seen = { stopReason: '', inputTokens: 0, outputTokens: 0 }
  const stream = streamClaude(messages, AbortSignal.any([request.signal, AbortSignal.timeout(110_000)]), { seen })
  let first: IteratorResult<string>
  try {
    first = await stream.next()
    if (first.done) {
      if (!seen.stopReason) throw new Error('empty answer')
      // Claude finished without a word. It was asked and paid for, so the pass is spent.
      first = { done: false, value: 'Claude chose not to answer this one. Try to ask in another way.' }
    }
  } catch (error) {
    // Someone who hangs up has still cost a call, so only a real failure is given back.
    if (!request.signal.aborted) await refund()
    console.error('claude failed:', error instanceof Error ? error.message : 'unknown')
    return fail('Claude did not answer. Your message was not used up, try again.', 502, 'upstream')
  }

  const encoder = new TextEncoder()
  return new Response(
    new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode(first.value))
        try {
          for await (const text of stream) controller.enqueue(encoder.encode(text))
          controller.close()
        } catch (error) {
          controller.error(error)
        }
      },
      async cancel() {
        await stream.return(undefined)
      },
    }),
    { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } },
  )
}
