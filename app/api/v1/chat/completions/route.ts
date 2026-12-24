import { randomUUID } from 'node:crypto'
import { askClaude, collect, events, failure, identify, readBody, type Reply } from '@/lib/apiServer'
import { readAsk } from '@/lib/gateway'
import { MODEL, type Seen } from '@/lib/relay'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

const line = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`
const finish = (seen: Seen) => (seen.stopReason === 'max_tokens' ? 'length' : seen.stopReason === 'refusal' ? 'content_filter' : 'stop')
const usage = (seen: Seen) => ({
  prompt_tokens: seen.inputTokens,
  completion_tokens: seen.outputTokens,
  total_tokens: seen.inputTokens + seen.outputTokens,
})

async function* stream(id: string, created: number, reply: Reply, withUsage: boolean): AsyncGenerator<string> {
  const chunk = (delta: object, finish_reason: string | null = null) => ({
    id, object: 'chat.completion.chunk', created, model: MODEL, choices: [{ index: 0, delta, finish_reason }],
  })
  yield line({ ...chunk({ role: 'assistant', content: '' }), zlaude: reply.receipt })
  try {
    for await (const content of reply.text) yield line(chunk({ content }))
  } catch {
    yield line({ error: { type: 'upstream', code: 'upstream', message: 'The connection to Claude dropped before the answer was done.' } })
    return
  }
  yield line(chunk({}, finish(reply.seen)))
  if (withUsage) yield line({ ...chunk({}), choices: [], usage: usage(reply.seen) })
  yield 'data: [DONE]\n\n'
}

/** OpenAI's chat format, for everything that already speaks it. The answer still comes from Claude. */
export async function POST(request: Request) {
  try {
    const caller = await identify(request, 'ask')
    const ask = readAsk(await readBody(request), 'openai')
    const reply = await askClaude(request, caller, ask)
    const id = `chatcmpl-${randomUUID().replaceAll('-', '')}`
    const created = Math.floor(Date.now() / 1000)
    if (ask.stream) return events(stream(id, created, reply, ask.streamUsage), reply.headers)
    const content = await collect(reply.text)
    return Response.json(
      {
        id, object: 'chat.completion', created, model: MODEL,
        choices: [{ index: 0, message: { role: 'assistant', content, refusal: null }, logprobs: null, finish_reason: finish(reply.seen) }],
        usage: usage(reply.seen),
        zlaude: reply.receipt,
      },
      { headers: reply.headers },
    )
  } catch (error) {
    return failure(error)
  }
}
