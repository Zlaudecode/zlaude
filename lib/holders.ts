import 'server-only'
import { ed25519 } from '@noble/curves/ed25519'
import bs58 from 'bs58'
import { HOLDER_TIERS, holderMessage } from './limits'

/**
 * The coin check. It only decides how many blind passes a wallet gets. The
 * passes themselves carry no trace of the wallet, so the chat never knows.
 */

/** The coin the chat asks for. Only the server knows it, so it can be set while the site shows no address. */
export const gateMint = process.env.COIN_MINT ?? ''

export function ownsWallet(wallet: string, signature: string, message = holderMessage(wallet)): boolean {
  try {
    const key = bs58.decode(wallet)
    const sig = bs58.decode(signature)
    return key.length === 32 && sig.length === 64 && ed25519.verify(sig, new TextEncoder().encode(message), key)
  } catch {
    return false
  }
}

export async function messagesFor(wallet: string): Promise<number> {
  const rpc = process.env.SOLANA_RPC_URL
  if (!gateMint || !rpc) return 0
  const res = await fetch(rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [wallet, { mint: gateMint }, { encoding: 'jsonParsed' }],
    }),
    signal: AbortSignal.timeout(8_000),
  })
  const body = (await res.json()) as {
    result?: { value: { account: { data: { parsed: { info: { tokenAmount: { uiAmount: number | null } } } } } }[] }
  }
  if (!body.result) throw new Error('The balance could not be read.')
  const coins = body.result.value.reduce((sum, a) => sum + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0)
  return HOLDER_TIERS.find((tier) => coins >= tier.coins)?.messages ?? 0
}
