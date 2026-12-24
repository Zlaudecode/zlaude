import { randomUUID } from 'node:crypto'
import { askClaude, collect, events, failure, identify, readBody, type Reply } from '@/lib/apiServer'
import { readAsk } from '@/lib/gateway'
import { MODEL } from '@/lib/relay'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

const line = (data: { type: string } & Record<string, unknown>) => `event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`

async function* stream(id: string, reply: Reply): AsyncGenerator<string> {
  const { seen, receipt } = reply
  yield line({
    type: 'message_start',
    message: {
      id, type: 'message', role: 'assistant', model: MODEL, content: [], stop_reason: null, stop_sequence: null,
      usage: { input_tokens: seen.inputTokens, output_tokens: 0 },
      zlaude: receipt,
    },
  })
  yield line({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } })
  try {
    for await (const text of reply.text) yield line({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } })
  } catch {
    yield line({ type: 'error', error: { type: 'upstream', message: 'The connection to Claude dropped before the answer was done.' } })
    return
  }
  yield line({ type: 'content_block_stop', index: 0 })
  yield line({ type: 'message_delta', delta: { stop_reason: seen.stopReason || 'end_turn', stop_sequence: null }, usage: { output_tokens: seen.outputTokens } })
  yield line({ type: 'message_stop' })
}

/** Anthropic's Messages format. Point their package at https://zlaude.fun/api and it works. */
export async function POST(request: Request) {
  try {
    const caller = await identify(request, 'ask')
    const ask = readAsk(await readBody(request), 'anthropic')
    const reply = await askClaude(request, caller, ask)
    const id = `msg_${randomUUID().replaceAll('-', '')}`
    if (ask.stream) return events(stream(id, reply), reply.headers)
    const text = await collect(reply.text)
    return Response.json(
      {
        id, type: 'message', role: 'assistant', model: MODEL,
        content: [{ type: 'text', text }],
        stop_reason: reply.seen.stopReason || 'end_turn', stop_sequence: null,
        usage: { input_tokens: reply.seen.inputTokens, output_tokens: reply.seen.outputTokens },
        zlaude: reply.receipt,
      },
      { headers: reply.headers },
    )
  } catch (error) {
    return failure(error)
  }
}
