import { apiPoolKey, failure, identify, usedKey } from '@/lib/apiServer'
import { API_PER_MINUTE, msUntilTomorrow } from '@/lib/limits'
import { API_POOL, poolLeft } from '@/lib/pool'
import { read } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const caller = await identify(request, 'free')
    const [used, apiUsed, left] = await Promise.all([read(usedKey(caller.owner)), read(apiPoolKey()), poolLeft()])
    return Response.json(
      {
        per_day: caller.limit,
        used_today: used,
        left_today: Math.max(0, caller.limit - used),
        per_minute: API_PER_MINUTE,
        shared_pool_left: Math.max(0, Math.min(API_POOL - apiUsed, left)),
        resets_at: new Date(Date.now() + msUntilTomorrow()).toISOString(),
        key_expires_at: new Date(caller.expires * 1000).toISOString(),
      },
      { headers: { 'cache-control': 'no-store' } },
    )
  } catch (error) {
    return failure(error)
  }
}
