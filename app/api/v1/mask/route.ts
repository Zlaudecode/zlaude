import { failure, identify, readBody } from '@/lib/apiServer'
import { ApiError, conceal, MAX_INPUT_CHARS, readOptions } from '@/lib/gateway'

export const dynamic = 'force-dynamic'

/** Only the hiding, without asking Claude. Use it in front of any other AI. Costs no calls. */
export async function POST(request: Request) {
  try {
    await identify(request, 'free')
    const body = (await readBody(request)) as { text?: unknown; zlaude?: unknown } | null
    const text = body?.text
    if (typeof text !== 'string' || !text.trim()) throw new ApiError(400, 'invalid_request', 'text must be a text that is not empty.')
    if (text.length > MAX_INPUT_CHARS) throw new ApiError(413, 'too_long', `text can be at most ${MAX_INPUT_CHARS} characters.`)
    const options = readOptions(body?.zlaude)
    if (options.privacy === 'off') throw new ApiError(400, 'invalid_request', 'privacy "off" would do nothing here.')
    const { turns, hidden, labels, unsure } = conceal('', [{ role: 'user', content: text }], options)
    return Response.json({ text: turns[0].content, labels, hidden, unsure }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    return failure(error)
  }
}
