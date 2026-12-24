import { randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { Readable } from 'node:stream'
import * as zlib from 'node:zlib'
import { send } from './index.ts'
import type { Shield } from './shield.ts'

export type Proxy = { url: string; close: () => void }

/** Belong to one connection and must not be passed on. */
const HOP = new Set(['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'content-length', 'content-encoding', 'accept-encoding', 'expect', 'te', 'trailer', 'proxy-connection'])

async function read(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk as Buffer)
  const raw = Buffer.concat(chunks)
  const packed = request.headers['content-encoding']
  if (!packed || packed === 'identity') return raw.toString('utf8')
  if (packed === 'gzip') return zlib.gunzipSync(raw).toString('utf8')
  if (packed === 'br') return zlib.brotliDecompressSync(raw).toString('utf8')
  const zstd = (zlib as unknown as { zstdDecompressSync?: (data: Buffer) => Buffer }).zstdDecompressSync
  if (packed === 'zstd' && zstd) return zstd(raw).toString('utf8')
  throw new Error(`cannot read a request packed with ${packed}`)
}

/**
 * Listens on this computer only. The address holds a random part, so another
 * program or a web page cannot use it without having been told.
 */
export function startProxy(shield: Shield, upstream: string, saw?: (body: string) => void): Promise<Proxy> {
  const key = randomBytes(12).toString('hex')
  const base = upstream.replace(/\/+$/, '')

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    const fail = (status: number, message: string) => {
      if (response.headersSent) return response.destroy()
      response.writeHead(status, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ type: 'error', error: { type: 'zlaude', message: `zlaude: ${message}` } }))
    }
    const path = request.url ?? '/'
    if (!path.startsWith(`/${key}/`)) return fail(404, 'unknown address')

    const stop = new AbortController()
    response.on('close', () => stop.abort())
    const headers = new Headers()
    for (const [name, value] of Object.entries(request.headers)) {
      if (!HOP.has(name) && value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value)
    }
    const url = base + path.slice(key.length + 1)
    const method = request.method ?? 'GET'
    try {
      let reply: Response
      if (method === 'GET' || method === 'HEAD') reply = await fetch(url, { method, headers, signal: stop.signal })
      else {
        let body: string
        try {
          body = await read(request)
          JSON.parse(body)
        } catch (error) {
          return fail(400, `not sent, because it could not be read (${(error as Error).message})`)
        }
        reply = await send(shield, url, { method, headers, body, signal: stop.signal }, fetch, saw)
      }
      const back: Record<string, string> = {}
      reply.headers.forEach((value, name) => {
        if (!HOP.has(name)) back[name] = value
      })
      response.writeHead(reply.status, back)
      if (!reply.body) return response.end()
      Readable.fromWeb(reply.body as Parameters<typeof Readable.fromWeb>[0])
        .on('error', () => response.destroy())
        .pipe(response)
    } catch (error) {
      if (!stop.signal.aborted) fail(502, `no connection to ${new URL(base).host} (${(error as Error).message})`)
    }
  }

  const server = createServer((request, response) => void answer(request, response))
  // Codex starts with a WebSocket. This answer makes it use plain requests, which can be read here.
  server.on('upgrade', (_request, socket) => socket.end('HTTP/1.1 426 Upgrade Required\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'))
  server.requestTimeout = 0
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo
      resolve({ url: `http://127.0.0.1:${port}/${key}`, close: () => (server.closeAllConnections(), server.close()) })
    })
  })
}
