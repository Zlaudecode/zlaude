import { makeKey } from '@/lib/apiKey'
import { failure, readBody } from '@/lib/apiServer'
import { ApiError } from '@/lib/gateway'
import { messagesFor, ownsWallet } from '@/lib/holders'
import { apiKeyMessage, MIN_COINS, today } from '@/lib/limits'
import { visitorId } from '@/lib/passServer'
import { chatReady } from '@/lib/pool'
import { add } from '@/lib/store'

export const dynamic = 'force-dynamic'

const KEYS_PER_DAY = 10

/** A signature from a wallet that holds the coin, in exchange for a key. The key is shown once and not kept. */
export async function POST(request: Request) {
  try {
    if (!chatReady) throw new ApiError(503, 'closed', 'Zlaude is not open right now.')
    const { wallet, signature } = ((await readBody(request)) ?? {}) as { wallet?: unknown; signature?: unknown }
    if (typeof wallet !== 'string' || typeof signature !== 'string' || !ownsWallet(wallet, signature, apiKeyMessage(wallet))) {
      throw new ApiError(401, 'authentication_error', 'That signature does not match the wallet.')
    }
    // One connection only gets so many, so the same coins cannot be passed around to make a pile of keys.
    if ((await add(`keys:${today()}:${visitorId(request)}`, 1)) > KEYS_PER_DAY) {
      throw new ApiError(429, 'rate_limit', 'Too many keys were made from this connection today.')
    }
    const perDay = await messagesFor(wallet)
    if (perDay === 0) {
      throw new ApiError(403, 'not_a_holder', `This wallet holds less than ${MIN_COINS.toLocaleString('en-US')} $ZLAUDE.`)
    }
    return Response.json({ ...(await makeKey(wallet)), per_day: perDay }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    return failure(error)
  }
}
