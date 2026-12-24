import { storeReady, sweep } from '@/lib/store'

export const dynamic = 'force-dynamic'

/** Runs once a day and deletes counters that have expired. Safe for anyone to call. */
export async function GET() {
  if (storeReady) await sweep()
  return new Response(null, { status: 204 })
}
