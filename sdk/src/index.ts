import { Shield, type Settings } from './shield.ts'

export { Shield, type Settings }
export type { Mode } from './find.ts'

type Fetch = typeof fetch

/** Sends one request with the private parts hidden, and puts them back in the answer. */
export async function send(shield: Shield, url: string | URL, init: RequestInit & { body: string }, go: Fetch = fetch, saw?: (body: string) => void): Promise<Response> {
  // If it cannot be read it is not sent. An error here is better than a leak.
  const body = JSON.stringify(shield.maskBody(JSON.parse(init.body)))
  saw?.(body)
  const headers = new Headers(init.headers)
  headers.delete('content-length')
  // Codex also writes the project folder in a header, and your name is in it.
  headers.forEach((value, name) => {
    if (name.startsWith('x-') && name !== 'x-api-key') headers.set(name, shield.tag(value))
  })
  const answer = await go(url, { ...init, headers, body })

  const back = new Headers(answer.headers)
  // The text gets another length, and fetch has already unpacked it.
  back.delete('content-length')
  back.delete('content-encoding')
  const about = { status: answer.status, statusText: answer.statusText, headers: back }
  const type = answer.headers.get('content-type') ?? ''
  if (!answer.body) return new Response(null, about)
  if (type.includes('text/event-stream')) return new Response(answer.body.pipeThrough(shield.stream()), about)
  const text = await answer.text()
  // Errors go back word for word. The agents read them to know what to try next.
  if (!answer.ok || !type.includes('json')) return new Response(shield.restore(text, type.includes('json')), about)
  return new Response(JSON.stringify(shield.restoreBody(JSON.parse(text))), about)
}

/**
 * For your own app. Hides on the machine it runs on, before anything is sent.
 *
 *   const claude = new Anthropic({ fetch: zlaude().fetch })
 */
export function zlaude(settings: Settings = {}) {
  const shield = new Shield({ mode: 'text', ...settings })
  const hidden: Fetch = async (input, init) => {
    const request = new Request(input, init)
    if (request.method === 'GET' || request.method === 'HEAD') return fetch(request)
    const body = await request.text()
    return send(shield, request.url, { method: request.method, headers: request.headers, signal: request.signal, body })
  }
  return {
    fetch: hidden,
    hide: (text: string) => shield.mask(text),
    show: (text: string) => shield.restore(text),
    get hidden() {
      return shield.hidden
    },
  }
}
