'use client'

import bs58 from 'bs58'
import { holderMessage } from './limits'

/** Talks to the wallets people have installed. No wallet library, no transactions, only a signature. */

type Key = { toBase58: () => string }
type Provider = {
  publicKey: Key | null
  isPhantom?: boolean
  connect: () => Promise<{ publicKey: Key } | void>
  signMessage?: (message: Uint8Array, display?: string) => Promise<{ signature: Uint8Array } | Uint8Array>
}
export type Wallet = { name: string; provider: Provider }

export function findWallets(): Wallet[] {
  const w = window as Window & { phantom?: { solana?: Provider }; solana?: Provider; solflare?: Provider; backpack?: Provider }
  const found: Wallet[] = []
  const phantom = w.phantom?.solana ?? (w.solana?.isPhantom ? w.solana : undefined)
  if (phantom) found.push({ name: 'Phantom', provider: phantom })
  if (w.solflare) found.push({ name: 'Solflare', provider: w.solflare })
  if (w.backpack) found.push({ name: 'Backpack', provider: w.backpack })
  if (found.length === 0 && w.solana) found.push({ name: 'Browser wallet', provider: w.solana })
  return found
}

/** Opens this page inside Phantom, which is where a phone has its wallet. */
export function phantomLink(): string {
  const here = window.location.href
  return `https://phantom.app/ul/browse/${encodeURIComponent(here)}?ref=${encodeURIComponent(window.location.origin)}`
}

export async function proveHolder({ provider }: Wallet, message = holderMessage): Promise<{ wallet: string; signature: string }> {
  try {
    const result = await provider.connect()
    const key = (result && result.publicKey) || provider.publicKey
    if (!key) throw new Error('The wallet did not return an account.')
    if (!provider.signMessage) throw new Error('This wallet cannot sign messages. Try Phantom or Solflare.')
    const wallet = key.toBase58()
    const signed = await provider.signMessage(new TextEncoder().encode(message(wallet)), 'utf8')
    return { wallet, signature: bs58.encode(signed instanceof Uint8Array ? signed : new Uint8Array(signed.signature)) }
  } catch (error) {
    const code = (error as { code?: number }).code
    if (code === 4001) throw new Error('You said no in the wallet. Nothing happened.')
    throw error instanceof Error ? error : new Error('The wallet did not answer.')
  }
}
