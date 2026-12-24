import 'server-only'
import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

/**
 * The only things the server remembers: how much of today's pool is left, which
 * passes are spent, how many passes a visitor has picked up today, and for the
 * API how many calls a scrambled wallet has made and which of its keys is the
 * newest. Every row has an end date and is deleted after it. No message ever
 * goes in here.
 */

const url = process.env.DATABASE_URL
const inDevelopment = process.env.NODE_ENV === 'development'
export const storeReady = Boolean(url) || inDevelopment

type Sql = NeonQueryFunction<false, false>
let ready: Promise<Sql> | null = null

async function database(): Promise<Sql | null> {
  if (!url) {
    if (!inDevelopment) throw new Error('No store is configured.')
    return null
  }
  ready ??= (async () => {
    const sql = neon(url)
    await sql`create table if not exists counters (key text primary key, n integer not null, expires timestamptz not null)`
    return sql
  })().catch((error) => {
    ready = null
    throw error
  })
  return ready
}

// Local development only, so the site runs without a database.
const local = ((globalThis as { __zlaude?: Map<string, number> }).__zlaude ??= new Map<string, number>())

/** Adds `n` and returns the new total. */
export async function add(key: string, n: number): Promise<number> {
  const sql = await database()
  if (!sql) {
    const total = (local.get(key) ?? 0) + n
    local.set(key, total)
    return total
  }
  const rows = (await sql`
    insert into counters (key, n, expires) values (${key}, ${n}, now() + interval '26 hours')
    on conflict (key) do update set n = counters.n + excluded.n
    returning n`) as { n: number }[]
  return rows[0].n
}

/** Adds one and moves the end date, for the few things that must live longer than a day. */
export async function renew(key: string, days: number): Promise<number> {
  const sql = await database()
  if (!sql) return add(key, 1)
  const rows = (await sql`
    insert into counters (key, n, expires) values (${key}, 1, now() + ${days} * interval '1 day')
    on conflict (key) do update set n = counters.n + 1, expires = excluded.expires
    returning n`) as { n: number }[]
  return rows[0].n
}

export async function read(key: string): Promise<number> {
  const sql = await database()
  if (!sql) return local.get(key) ?? 0
  const rows = (await sql`select n from counters where key = ${key}`) as { n: number }[]
  return rows[0]?.n ?? 0
}

/** True the first time a key is claimed, false every time after. */
export async function claimOnce(key: string): Promise<boolean> {
  const sql = await database()
  if (!sql) {
    if (local.has(key)) return false
    local.set(key, 1)
    return true
  }
  const rows = (await sql`
    insert into counters (key, n, expires) values (${key}, 1, now() + interval '26 hours')
    on conflict (key) do nothing returning n`) as unknown[]
  return rows.length === 1
}

export async function release(key: string): Promise<void> {
  const sql = await database()
  if (!sql) local.delete(key)
  else await sql`delete from counters where key = ${key}`
}

export async function sweep(): Promise<void> {
  const sql = await database()
  if (sql) await sql`delete from counters where expires < now()`
}
