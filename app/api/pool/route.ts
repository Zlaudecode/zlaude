import { publicJwk } from '@/lib/passServer'
import { chatReady, DAILY_POOL, poolLeft } from '@/lib/pool'

export const dynamic = 'force-dynamic'

export async function GET() {
  const headers = { 'cache-control': 'no-store' }
  if (!chatReady) return Response.json({ open: false, left: 0, total: DAILY_POOL, coin: false }, { headers })
  try {
    const [left, key] = await Promise.all([poolLeft(), publicJwk()])
    return Response.json({ open: true, left, total: DAILY_POOL, key, coin: true }, { headers })
  } catch {
    return Response.json({ open: false, left: 0, total: DAILY_POOL, coin: false }, { headers })
  }
}
