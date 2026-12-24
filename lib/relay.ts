import 'server-only'

/** Claude through the relay, in Anthropic's message format. The relay address and key stay in the environment. */

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

const BASE = process.env.RELAY_BASE_URL
const KEY = process.env.RELAY_API_KEY
export const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6'

const SYSTEM = `You are Claude, reached through Zlaude, a site that hides personal details before they reach you.

Labels in square brackets such as [NAME_1], [AMOUNT_2], [WALLET_1], [PLACE_1], [COMPANY_1] or [HIDDEN_1] stand for real values that were removed in the user's browser. The browser puts the real values back into your answer.

- Use a label exactly as written whenever you mean that value, including the brackets. Example: "Hi [NAME_1]".
- The same label always means the same value. Never invent a new label.
- Never guess what is behind a label and never ask the user to reveal it. Do not comment on the labels.
- If a calculation needs a hidden amount, give the method with the label in it, and mention that the user can tap that black bar before sending if they want you to see the number.
- Answer in the user's language. Be direct and useful. Keep it short unless the task needs length.`

/** The same rules for the API, where the app decides the tone. Only sent when something is hidden. */
export const LABEL_RULES = `Labels in square brackets such as [NAME_1], [AMOUNT_2] or [HIDDEN_1] stand for real values that were removed before the text reached you. They are put back into your answer afterwards.

- Use a label exactly as written whenever you mean that value, including the brackets. Example: "Hi [NAME_1]".
- The same label always means the same value. Never invent a new label.
- Never guess what is behind a label and never ask for it. Do not mention the labels or explain how you used them.
- If a calculation needs a hidden amount, give the method with the label in it.`

/** Filled in while the answer arrives. stopReason stays empty until Claude says it is done. */
export type Seen = { stopReason: string; inputTokens: number; outputTokens: number }

export class UpstreamError extends Error {}

/** Opens the stream and yields plain text as it arrives. */
export async function* streamClaude(
  messages: ChatMessage[],
  signal: AbortSignal,
  { system = SYSTEM, maxTokens = 2_000, seen, effort }: { system?: string; maxTokens?: number; seen?: Seen; effort?: 'low' } = {},
): AsyncGenerator<string> {
  if (!BASE || !KEY) throw new UpstreamError('relay is not configured')
  const res = await fetch(`${BASE}/claude/v1/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      ...(system ? { system } : {}),
      messages,
      stream: true,
      max_tokens: maxTokens,
      thinkingFlag: false,
      ...(effort ? { output_config: { effort } } : {}),
    }),
    cache: 'no-store',
    signal,
  })

  // The relay can report a failure as plain JSON with status 200, so check the type too.
  if (!res.ok || !res.body || !res.headers.get('content-type')?.includes('text/event-stream')) {
    const text = await res.text().catch(() => '')
    let reason = `status ${res.status}`
    try {
      const data = JSON.parse(text) as { code?: number; msg?: string; content?: { type: string; text?: string }[] }
      const answer = data.content?.map((c) => c.text ?? '').join('')
      if (answer) {
        yield answer
        return
      }
      reason = `${data.code ?? res.status} ${data.msg ?? ''}`
    } catch {
      // Not JSON. The status is all there is.
    }
    throw new UpstreamError(reason)
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    buffer += value ?? ''
    const lines = buffer.split('\n')
    buffer = done ? '' : (lines.pop() ?? '')
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (!data || data === '[DONE]') continue
      let event: {
        type?: string
        delta?: { type?: string; text?: string; stop_reason?: string }
        message?: { usage?: { input_tokens?: number; output_tokens?: number } }
        usage?: { input_tokens?: number; output_tokens?: number }
        error?: { message?: string }
        code?: number
        msg?: string
      }
      try {
        event = JSON.parse(data)
      } catch {
        continue
      }
      if (event.type === 'error' || (event.code && event.code >= 400)) {
        throw new UpstreamError(event.error?.message ?? event.msg ?? 'stream error')
      }
      if (seen) {
        const usage = event.usage ?? event.message?.usage
        seen.inputTokens = usage?.input_tokens || seen.inputTokens
        seen.outputTokens = usage?.output_tokens || seen.outputTokens
        seen.stopReason = event.delta?.stop_reason ?? seen.stopReason
      }
      if (event.type === 'content_block_delta' && event.delta?.text) yield event.delta.text
    }
    if (done) return
  }
}
