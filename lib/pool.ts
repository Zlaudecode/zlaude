import 'server-only'
import { gateMint } from './holders'
import { passesReady } from './passServer'
import { add, read, storeReady } from './store'
import { today } from './limits'

/** Messages the whole site can send per day. This is what caps the bill. */
export const DAILY_POOL = Math.max(0, Number(process.env.DAILY_POOL ?? 500) || 0)

/**
 * The API spends from the same pool, so it can never make the bill bigger. It
 * may only use a part of it, so a busy bot cannot close the chat for everyone.
 */
export const API_POOL = Math.min(DAILY_POOL, Math.max(0, Number(process.env.API_POOL ?? Math.floor(DAILY_POOL * 0.4)) || 0))

/** False until every key is in place. The chat then says so, instead of failing. */
export const chatReady =
  Boolean(gateMint) && Boolean(process.env.SOLANA_RPC_URL) && Boolean(process.env.RELAY_API_KEY) && passesReady && storeReady

const key = () => `pool:${today()}`

export async function poolLeft(): Promise<number> {
  return Math.max(0, DAILY_POOL - (await read(key())))
}

export async function takeFromPool(): Promise<boolean> {
  const used = await add(key(), 1)
  if (used <= DAILY_POOL) return true
  await add(key(), -1)
  return false
}

export async function returnToPool(): Promise<void> {
  await add(key(), -1)
}
