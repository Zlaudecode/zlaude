'use client'

import { RSABSSA } from '@cloudflare/blindrsa-ts'
import { today } from './limits'

/** The browser's half of the anonymous passes. See passServer.ts. */

export type Pass = { message: string; signature: string }
export type Pool = { open: boolean; left: number; total: number; key?: JsonWebKey; coin: boolean }

const suite = RSABSSA.SHA384.PSS.Randomized()
const STORAGE = 'zlaude-passes'

const encode = (bytes: Uint8Array) => {
  let text = ''
  bytes.forEach((b) => (text += String.fromCharCode(b)))
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const decode = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export function savedPasses(): Pass[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null') as { day: string; passes: Pass[] } | null
    return saved?.day === today() ? saved.passes : []
  } catch {
    return []
  }
}

export function savePasses(passes: Pass[]) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ day: today(), passes }))
  } catch {
    // Private windows can refuse storage. The passes then live as long as the tab.
  }
}

export async function fetchPool(): Promise<Pool> {
  const res = await fetch('/api/pool', { cache: 'no-store' })
  return (await res.json()) as Pool
}

/** Makes `count` passes, has them signed blind, and checks every signature. */
export async function collectPasses(jwk: JsonWebKey, count: number, proof: { wallet: string; signature: string }): Promise<Pass[]> {
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-PSS', hash: 'SHA-384' }, true, ['verify'])
  const drafts = await Promise.all(
    Array.from({ length: count }, async () => {
      const day = new TextEncoder().encode(`${today()}:`)
      const raw = new Uint8Array(day.length + 16)
      raw.set(day)
      raw.set(crypto.getRandomValues(new Uint8Array(16)), day.length)
      const message = suite.prepare(raw)
      return { message, ...(await suite.blind(key, message)) }
    }),
  )

  const res = await fetch('/api/pass', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...proof, blinded: drafts.map((d) => encode(d.blindedMsg)) }),
  })
  const body = (await res.json()) as { signed?: string[]; error?: string }
  if (!res.ok || !body.signed) throw new Error(body.error ?? 'Could not get your messages.')

  return Promise.all(
    body.signed.map(async (signature, i) => ({
      message: encode(drafts[i].message),
      signature: encode(await suite.finalize(key, drafts[i].message, decode(signature), drafts[i].inv)),
    })),
  )
}
