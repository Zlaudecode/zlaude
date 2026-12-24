import 'server-only'
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto'
import bs58 from 'bs58'
import { API_KEY_DAYS } from './limits'
import { read, renew } from './store'

/**
 * API keys. There is no list of them. A key is the wallet's address, locked
 * with a secret only the server has, so the server learns whose key it is when
 * the key is used and at no other time. What is stored is one number per
 * scrambled wallet: which key is the newest. Making a new key kills the old one.
 */

const PREFIX = 'zl_'
const secret = (use: string) => createHash('sha256').update(`${use}:${process.env.PASS_PRIVATE_KEY ?? ''}`).digest()

export type ApiKey = { wallet: string; owner: string; generation: number; expires: number }

/** A wallet's name in the store. Cannot be turned back into the address without the secret. */
export const ownerId = (wallet: string) => createHmac('sha256', secret('api-owner')).update(wallet).digest('base64url').slice(0, 22)

export async function makeKey(wallet: string): Promise<{ key: string; expires: number }> {
  const generation = await renew(`apikey:${ownerId(wallet)}`, API_KEY_DAYS + 1)
  const expires = Math.floor(Date.now() / 1000) + API_KEY_DAYS * 86_400
  const body = Buffer.alloc(40)
  body.set(bs58.decode(wallet), 0)
  body.writeUInt32BE(generation, 32)
  body.writeUInt32BE(expires, 36)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', secret('api-key'), iv)
  const locked = Buffer.concat([cipher.update(body), cipher.final()])
  return { key: PREFIX + Buffer.concat([iv, cipher.getAuthTag(), locked]).toString('base64url'), expires }
}

/** Opens a key. Null when it is made up, changed or too old. Costs no database call, so guessing is cheap for us. */
export function openKey(key: string): ApiKey | null {
  if (!key.startsWith(PREFIX) || key.length !== PREFIX.length + 91) return null
  try {
    const raw = Buffer.from(key.slice(PREFIX.length), 'base64url')
    if (raw.length !== 68) return null
    const decipher = createDecipheriv('aes-256-gcm', secret('api-key'), raw.subarray(0, 12), { authTagLength: 16 })
    decipher.setAuthTag(raw.subarray(12, 28))
    const body = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()])
    const expires = body.readUInt32BE(36)
    if (expires * 1000 < Date.now()) return null
    const wallet = bs58.encode(body.subarray(0, 32))
    return { wallet, owner: ownerId(wallet), generation: body.readUInt32BE(32), expires }
  } catch {
    return null
  }
}

export const newestGeneration = (owner: string) => read(`apikey:${owner}`)
