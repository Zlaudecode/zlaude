import 'server-only'
import { constants, createHash, createHmac, createPrivateKey, privateDecrypt, type KeyObject } from 'node:crypto'
import { RSABSSA } from '@cloudflare/blindrsa-ts'
import { today } from './limits'

/**
 * Anonymous passes, RFC 9474 blind signatures.
 *
 * The browser makes a random pass, scrambles it and asks for a signature. We
 * sign without seeing it. Later the browser shows the unscrambled pass. We can
 * check that we signed it, but not when, or for whom.
 */

const suite = RSABSSA.SHA384.PSS.Randomized()
const ALGORITHM = { name: 'RSA-PSS', hash: 'SHA-384' }

type Keys = { privateKey: KeyObject; publicKey: CryptoKey; publicJwk: JsonWebKey }
let keys: Promise<Keys> | null = null

export const passesReady = Boolean(process.env.PASS_PRIVATE_KEY)

function load(): Promise<Keys> {
  keys ??= (async () => {
    const raw = process.env.PASS_PRIVATE_KEY
    if (!raw) throw new Error('PASS_PRIVATE_KEY is missing')
    const jwk = JSON.parse(Buffer.from(raw, 'base64url').toString()) as JsonWebKey
    const publicJwk: JsonWebKey = { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'PS384', ext: true }
    return {
      privateKey: createPrivateKey({ key: jwk as Record<string, string>, format: 'jwk' }),
      publicKey: await crypto.subtle.importKey('jwk', publicJwk, ALGORITHM, true, ['verify']),
      publicJwk,
    }
  })()
  return keys
}

export async function publicJwk(): Promise<JsonWebKey> {
  return (await load()).publicJwk
}

/**
 * A blind signature is the plain RSA private operation on whatever comes in,
 * which is what "decrypt without padding" does. OpenSSL is far faster at it
 * than the library's JavaScript version.
 */
export async function signBlinded(blinded: string[]): Promise<string[]> {
  const { privateKey } = await load()
  return blinded.map((item) =>
    privateDecrypt({ key: privateKey, padding: constants.RSA_NO_PADDING }, Buffer.from(item, 'base64url')).toString('base64url'),
  )
}

/** Returns the id to mark as spent, or null when the pass is not ours or not for today. */
export async function checkPass(pass: { message: string; signature: string }): Promise<string | null> {
  try {
    const message = new Uint8Array(Buffer.from(pass.message, 'base64url'))
    const signature = new Uint8Array(Buffer.from(pass.signature, 'base64url'))
    // 32 random bytes from the blind signature scheme, then "2026-12-22:" and 16 random bytes.
    if (message.length !== 32 + 11 + 16) return null
    const day = Buffer.from(message.slice(32, 42)).toString()
    if (day !== today() && day !== today(Date.now() - 10 * 60_000)) return null
    const { publicKey } = await load()
    if (!(await suite.verify(publicKey, signature, message))) return null
    return createHash('sha256').update(message).digest('base64url')
  } catch {
    return null
  }
}

/** A visitor's address, scrambled with a secret and the date, so it means nothing tomorrow. */
export function visitorId(request: Request): string {
  const ip =
    request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  // One home gets a whole /64 on IPv6, so count that as one visitor.
  const block = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip
  return createHmac('sha256', process.env.PASS_PRIVATE_KEY ?? 'local')
    .update(`${today()}:${block}`)
    .digest('base64url')
    .slice(0, 22)
}
