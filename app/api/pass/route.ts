import { messagesFor, ownsWallet } from '@/lib/holders'
import { MIN_COINS, PER_CONNECTION, today } from '@/lib/limits'
import { signBlinded, visitorId } from '@/lib/passServer'
import { chatReady } from '@/lib/pool'
import { add } from '@/lib/store'

export const dynamic = 'force-dynamic'

const fail = (error: string, status: number) => Response.json({ error }, { status })

type Body = { blinded?: unknown; wallet?: unknown; signature?: unknown }

/** Hands out blind signatures. Never sees the passes it signs. */
export async function POST(request: Request) {
  if (!chatReady) return fail('The chat is not open yet.', 503)

  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return fail('Bad request.', 400)
  }

  const blinded = body.blinded
  if (
    !Array.isArray(blinded) ||
    blinded.length === 0 ||
    blinded.length > 100 ||
    !blinded.every((b): b is string => typeof b === 'string' && b.length > 300 && b.length < 400)
  ) {
    return fail('Bad request.', 400)
  }

  try {
    if (typeof body.wallet !== 'string' || typeof body.signature !== 'string' || !ownsWallet(body.wallet, body.signature)) {
      return fail('That signature does not match the wallet.', 401)
    }
    const allowed = await messagesFor(body.wallet)
    if (allowed === 0) return fail(`This wallet holds less than ${MIN_COINS.toLocaleString('en-US')} $ZLAUDE.`, 403)

    // Count first and give back what goes over, so two requests at once cannot both slip through.
    const take = async (who: string, limit: number, want: number) => {
      const key = `issued:${today()}:${who}`
      const before = (await add(key, want)) - want
      const got = Math.max(0, Math.min(want, limit - before))
      if (got < want) await add(key, got - want)
      return got
    }
    const byWallet = await take(`wallet:${body.wallet}`, allowed, blinded.length)
    if (byWallet === 0) return fail('This wallet has picked up all its messages for today.', 429)
    const grant = await take(`ip:${visitorId(request)}`, PER_CONNECTION, byWallet)
    if (grant < byWallet) await add(`issued:${today()}:wallet:${body.wallet}`, grant - byWallet)
    if (grant === 0) return fail('Too many messages were picked up from this connection today.', 429)

    return Response.json({ signed: await signBlinded(blinded.slice(0, grant)) }, { headers: { 'cache-control': 'no-store' } })
  } catch {
    return fail('Something went wrong on our side. Try again.', 500)
  }
}
