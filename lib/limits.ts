/** Numbers the browser and the server must agree on. */

/** What a wallet must hold to use the chat: 0.2% of a supply of one billion. */
export const MIN_COINS = 2_000_000

/** Holding this many coins gives this many messages per day. Checked from the top. */
export const HOLDER_TIERS = [
  { coins: 10_000_000, share: '1%', messages: 100 },
  { coins: 5_000_000, share: '0.5%', messages: 50 },
  { coins: MIN_COINS, share: '0.2%', messages: 20 },
] as const

export const MOST_PER_DAY = HOLDER_TIERS[0].messages

/**
 * Most messages one connection can pick up per day, over all its wallets. Stops
 * the same coins from being passed between wallets to collect again and again.
 */
export const PER_CONNECTION = 100

/** What the wallet signs. The server builds the same text and compares. */
export function holderMessage(wallet: string): string {
  return `Zlaude: show that this wallet holds the coin.\nThis is free and moves nothing.\nWallet: ${wallet}\nDay: ${today()}`
}

/** Signed to get an API key. Not the same text as for the chat, so one signature can never be used for the other. */
export function apiKeyMessage(wallet: string): string {
  return `Zlaude: make an API key for this wallet.\nAn older key stops working.\nThis is free and moves nothing.\nWallet: ${wallet}\nDay: ${today()}`
}

/** API calls one key can make per minute, and how long a key lives. */
export const API_PER_MINUTE = 10
export const API_KEY_DAYS = 90

/** Longest single message, and longest conversation sent along with it. */
export const MAX_MESSAGE_CHARS = 8_000
export const MAX_HISTORY_CHARS = 24_000

/** The day a pass belongs to, in UTC. */
export function today(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10)
}

export function msUntilTomorrow(now = Date.now()): number {
  return Date.parse(`${today(now)}T00:00:00Z`) + 86_400_000 - now
}
