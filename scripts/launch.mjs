/**
 * Opens the chat when the coin is out: node scripts/launch.mjs
 * Stops if the coin is not on Solana yet. Add --check to only look.
 * The address waits in .env.local, which is never uploaded.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const root = new URL('..', import.meta.url).pathname
const mint = readFileSync(`${root}.env.local`, 'utf8').match(/^COIN_MINT_AT_LAUNCH=(\S+)$/m)?.[1]
if (!mint) throw new Error('COIN_MINT_AT_LAUNCH is missing in .env.local')

const res = await fetch('https://api.mainnet-beta.solana.com', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [mint, { encoding: 'jsonParsed' }] }),
})
const body = await res.json()
if (!body.result) throw new Error(`Solana did not answer: ${JSON.stringify(body.error ?? body)}`)
const parsed = body.result.value?.data?.parsed
if (parsed?.type !== 'mint') {
  console.log(`${mint}\nNot out yet. Nothing was changed.`)
  process.exit(1)
}
const { supply, decimals, extensions = [] } = parsed.info
const meta = extensions.find((e) => e.extension === 'tokenMetadata')?.state
console.log(`${mint}\nOut. Supply ${(Number(supply) / 10 ** decimals).toLocaleString('en-US')}, name ${meta?.name ?? 'unknown'}, ticker ${meta?.symbol ?? 'unknown'}`)
if (process.argv.includes('--check')) process.exit(0)

const vercel = (args, input) => execFileSync('vercel', args, { cwd: root, input: input ?? '', stdio: ['pipe', 'inherit', 'inherit'] })
// The first one shows the address, the second one decides who gets into the chat.
for (const name of ['NEXT_PUBLIC_COIN_MINT', 'COIN_MINT']) vercel(['env', 'add', name, 'production', '--force'], mint)
vercel(['deploy', '--prod', '--yes'])
console.log(await (await fetch('https://zlaude.fun/api/pool', { cache: 'no-store' })).text())
