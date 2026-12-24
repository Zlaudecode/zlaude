import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { find } from '../src/find.ts'
import { zlaude } from '../src/index.ts'
import { startProxy } from '../src/proxy.ts'
import { NOTE, Shield } from '../src/shield.ts'

// Made up, and put together here so no scanner takes them for real keys.
const KEY = 'sk-' + 'ant-api03-Zk3mQ9xLw2Rt7Yb1Nc8Vd5'
const WALLET = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
const found = (text: string) => find(text).map((s) => text.slice(s.start, s.end))
const events = (list: object[]) => list.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join('')
async function through(shield: Shield, text: string, size: number): Promise<Record<string, never>[]> {
  const bytes = new TextEncoder().encode(text)
  const source = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size))
      c.close()
    },
  })
  const out = await new Response(source.pipeThrough(shield.stream())).text()
  return out.split('\n\n').filter(Boolean).map((e) => JSON.parse(e.slice(e.indexOf('data: ') + 6)))
}

test('finds what is private in code', () => {
  const env = `NODE_ENV=production\nPORT=3000\nSTRIPE_KEY=${KEY}\nDB_PASSWORD="correct horse 9"\nDATABASE_URL=postgres://me:pw12345@db.host.io/app\nADMIN_LOGIN=blueberry-pie\n`
  const got = found(env)
  for (const v of [KEY, 'correct horse 9', 'postgres://me:pw12345@db.host.io/app', 'blueberry-pie']) assert.ok(got.includes(v), `${v} in ${got}`)
  assert.equal(got.length, 4)
  // The way Claude Code and cat -n show a file.
  assert.deepEqual(found(`     1→DB_PASSWORD=blueberry-pie\n     2→PORT=3000`), ['blueberry-pie'])
  const each: [string, string][] = [
    [`const customer = { name: 'Sarah Jones' }`, 'Sarah Jones'],
    [`// ask Peter Hansen about this`, 'Peter Hansen'],
    [`// treasury is ${WALLET}`, WALLET],
    [`owner: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F"`, '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'],
    [`to: 'sarah.jones@gmail.com',`, 'sarah.jones@gmail.com'],
    [`expect(total).toBe('$4,200')`, '$4,200'],
    [`password: hunter2`, 'hunter2'],
    [`"client_secret": "a8f3-kk2l-99xz"`, 'a8f3-kk2l-99xz'],
    [`curl -H "Authorization: Bearer abcdef0123456789abcd"`, 'abcdef0123456789abcd'],
    [`call me on +45 22 33 44 55`, '+45 22 33 44 55'],
    [`[${Array.from({ length: 64 }, (_, i) => (i * 37) % 256).join(',')}]`, `[${Array.from({ length: 64 }, (_, i) => (i * 37) % 256).join(',')}]`],
  ]
  for (const [text, value] of each) assert.deepEqual(found(text), [value], text)
})

test('leaves ordinary code alone', () => {
  for (const text of [
    `import type { Foo } from '@types/node'`, `@media (min-width: 640px) { color: red }`, `contract Token is ERC20 {} // Token.sol`, `echo $1 $2 $10`,
    `const apiKey = process.env.STRIPE_API_KEY`, `password: string`, `type Props = { token: string; secret?: string }`, `const token = await getToken(user)`,
    `"integrity": "sha512-LXeiyii0a7Zk3mQ9xLw2Rt7Yb1Nc8Vd5pP4qQ1rR6sS+tT2uU/vV8wW9xX=="`, `"js-tokens": "^4.0.0"`, `commit 082cdd796a2e9ea61cc5bd56fd14f4a64ad0e5e4`,
    `getServerSidePropsForUserProfileV2()`, `NODE_ENV=production next build`, `VERSION=1.2.3`, `PATH=/usr/local/bin`, `token: 'primary'`, `API_KEY=your-key-here`,
    `class Grant extends Model {}`, `Ruby, Julia and Rust`, `git@github.com:foo/bar.git`, `new Date('2026-12-24')`, `http://localhost:3000/api`, `id: 12345678`,
    `call Server Actions from the Example`, `'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'`,
  ]) assert.deepEqual(found(text), [], text)
})

test('the exact value comes back, also when only the case differs', () => {
  const s = new Shield({ hide: ['Falcon', 'falcon'] })
  const text = `class Falcon {} // falcon ${KEY} [NAME_1]`
  const hidden = s.mask(text)
  assert.ok(!/falcon|sk-ant/i.test(hidden), hidden)
  assert.equal(s.restore(hidden), text)
})

test('a request: everything private goes, the structure stays', () => {
  const s = new Shield()
  s.learn('oleander', 'NAME')
  const thinking = { type: 'thinking', thinking: 'about Sarah Jones', signature: 'sig' }
  const body = {
    model: 'claude', stream: true, metadata: { user_id: 'oleander' },
    system: [{ type: 'text', text: 'x-anthropic-billing: a' }, { type: 'text', text: 'cwd /Users/oleander/shop', cache_control: { type: 'ephemeral' } }],
    tools: [{ name: 'Read', description: 'reads /Users/oleander', input_schema: { type: 'object', properties: { name: { type: 'string' } } } }],
    messages: [
      { role: 'user', content: 'fix Sarah_test' },
      { role: 'assistant', content: [thinking, { type: 'tool_use', id: 'toolu_1', name: 'Write', input: { name: 'Sarah Jones', type: 'sarah.jones@gmail.com', deep: [{ id: WALLET }] } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: [{ type: 'text', text: `KEY=${KEY}` }] }] },
    ],
    something_new: { evidence: [{ text: `the key is ${KEY}` }] },
  }
  const out = s.maskBody(body) as typeof body
  const text = JSON.stringify({ ...out, metadata: 0, messages: [out.messages[0], (out.messages[1].content as object[])[1], out.messages[2]] })
  for (const v of ['oleander', 'Sarah Jones', 'sarah.jones', WALLET, KEY]) assert.ok(!text.includes(v), `${v} in ${text}`)
  assert.deepEqual(out.system[0], body.system[0])
  assert.deepEqual(out.system[1].cache_control, { type: 'ephemeral' })
  assert.equal(out.system.at(-1)?.text, NOTE)
  assert.deepEqual((out.messages[1].content as object[])[0], thinking)
  assert.equal(out.tools[0].name, 'Read')
  assert.deepEqual(out.tools[0].input_schema, body.tools[0].input_schema)
  assert.equal(out.metadata.user_id, 'oleander')
})

test('old messages look the same every time, also after a new name is found', () => {
  const s = new Shield()
  const one = { role: 'user', content: 'what does Falcon do' }
  const first = s.maskBody({ messages: [one] }) as { messages: object[] }
  s.learn('Falcon', 'HIDDEN')
  const second = s.maskBody({ messages: [one, { role: 'user', content: 'and Falcon now' }] }) as { messages: { content: string }[] }
  assert.deepEqual(second.messages[0], first.messages[0])
  assert.ok(!second.messages[1].content.includes('Falcon'))
})

test('Anthropic stream, cut anywhere, and the answer goes back as the model wrote it', async () => {
  for (let size = 1; size < 60; size += 7) {
    const s = new Shield()
    s.maskBody({ messages: [{ role: 'user', content: `Sarah Jones has ${KEY} and "quo\\te"` }] })
    s.learn('a"b\nc\\d', 'SECRET')
    const label = { name: s.mask('Sarah Jones'), key: s.mask('a"b\nc\\d') }
    const json = JSON.stringify({ file: `/tmp/${label.name}`, text: `x=${label.key}` })
    const text = `Hi ${label.name}, Zoe Miller says ZLAUDE_NAME_99. Z`
    const cut = (t: string) => t.match(/[\s\S]{1,5}/g) as string[]
    const list = await through(s, events([
      { type: 'message_start', message: { id: 'm' } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      ...cut(text).map((t) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } })),
      { type: 'content_block_stop', index: 0 },
      { type: 'content_block_start', index: 1, content_block: { type: 'tool_use', id: 't', name: 'Write', input: {} } },
      ...cut(json).map((t) => ({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: t } })),
      { type: 'content_block_stop', index: 1 },
      { type: 'message_stop' },
    ]), size)
    const join = (i: number, f: string) => (list as unknown as { type: string; index: number; delta: Record<string, string> }[]).filter((e) => e.type === 'content_block_delta' && e.index === i).map((e) => e.delta[f]).join('')
    assert.equal(join(0, 'text'), 'Hi Sarah Jones, Zoe Miller says ZLAUDE_NAME_99. Z')
    const input = JSON.parse(join(1, 'partial_json'))
    assert.deepEqual(input, { file: '/tmp/Sarah Jones', text: 'x=a"b\nc\\d' })
    const back = s.maskBody({ messages: [{ role: 'assistant', content: [{ type: 'text', text: join(0, 'text') }, { type: 'tool_use', id: 't', name: 'Write', input }] }] }) as { messages: { content: { text: string; input: object }[] }[] }
    assert.equal(back.messages[0].content[0].text, text)
    assert.deepEqual(back.messages[0].content[1].input, JSON.parse(json))
  }
})

test('OpenAI stream, both kinds', async () => {
  const s = new Shield()
  const label = s.mask('Sarah Jones')
  const args = JSON.stringify({ cmd: `echo ${label}` })
  const list = (await through(s, events([
    { type: 'response.output_text.delta', item_id: 'i', content_index: 0, delta: `Hi ${label.slice(0, 9)}` },
    { type: 'response.output_text.delta', item_id: 'i', content_index: 0, delta: label.slice(9) },
    { type: 'response.output_text.done', item_id: 'i', content_index: 0, text: `Hi ${label}` },
    { type: 'response.output_item.done', item: { type: 'function_call', call_id: 'c', arguments: args } },
    { type: 'response.output_item.done', item: { type: 'reasoning', encrypted_content: label } },
  ]), 11)) as unknown as { type: string; delta: string; text: string; item: { arguments: string; encrypted_content: string } }[]
  assert.equal(list.filter((e) => e.type.endsWith('.delta')).map((e) => e.delta).join(''), 'Hi Sarah Jones')
  assert.equal(list.find((e) => e.type.endsWith('text.done'))?.text, 'Hi Sarah Jones')
  assert.deepEqual(JSON.parse(list.at(-2)?.item.arguments ?? ''), { cmd: 'echo Sarah Jones' })
  assert.equal(list.at(-1)?.item.encrypted_content, label)
  const back = s.maskBody({ input: [{ type: 'function_call', call_id: 'c', arguments: '{"cmd":"echo Sarah Jones"}' }] }) as { input: { arguments: string }[] }
  assert.equal(back.input[1].arguments, args)

  const chat = (await through(s, [
    { choices: [{ index: 0, delta: { content: `Hi ${label}` } }] },
    { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
  ].map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), 9)) as unknown as { choices: { delta: { content?: string } }[] }[]
  assert.equal(chat.map((e) => e.choices[0].delta.content ?? '').join(''), 'Hi Sarah Jones')
})

test('the folder in a Codex header is hidden, the ids are not', () => {
  const s = new Shield()
  s.learn('søren', 'NAME')
  const id = '01a2a8bb-7e48-7222-a0f6-067338f65055'
  const header = `{"turn_id":"${id}","workspaces":{"/Users/s\\u00f8ren/shop":{"note":"æ"}}}`
  const out = s.tag(header)
  assert.ok(!/s(ø|\\u00f8)ren/.test(out) && /^[\x00-\x7f]*$/.test(out), out)
  assert.deepEqual(JSON.parse(out), { turn_id: id, workspaces: { '/Users/ZLAUDE_NAME_1/shop': { note: 'æ' } } })
  const body = s.maskBody({ input: [], client_metadata: { session_id: id, turn: header } }) as { client_metadata: object }
  assert.deepEqual(body.client_metadata, { session_id: id, turn: out })
})

test('the proxy: closed to others, says no when it cannot read, and hides', async () => {
  const seen: string[] = []
  const up = createServer((q, r) => {
    let b = ''
    q.on('data', (d) => (b += d)).on('end', () => {
      seen.push(b)
      r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ content: [{ type: 'text', text: 'ok ZLAUDE_NAME_1' }] }))
    })
  })
  await new Promise<void>((done) => up.listen(0, '127.0.0.1', done))
  const s = new Shield()
  const proxy = await startProxy(s, `http://127.0.0.1:${(up.address() as AddressInfo).port}`)
  const post = (url: string, body: string) => fetch(url, { method: 'POST', body })
  const body = JSON.stringify({ messages: [{ role: 'user', content: 'hi Sarah Jones' }] })
  assert.equal((await post(`${new URL(proxy.url).origin}/v1/messages`, body)).status, 404)
  assert.equal((await post(`${proxy.url}/v1/messages`, 'Sarah Jones')).status, 400)
  assert.equal((await post(`${proxy.url}/v1/messages`, '["Sarah Jones"]')).ok, false)
  assert.equal(seen.length, 0)
  const answer = await (await post(`${proxy.url}/v1/messages`, body)).json()
  assert.equal(answer.content[0].text, 'ok Sarah Jones')
  assert.ok(!seen[0].includes('Sarah'))

  const app = zlaude()
  const own = await app.fetch(`http://127.0.0.1:${(up.address() as AddressInfo).port}/v1/messages`, { method: 'POST', body })
  assert.equal((await own.json()).content[0].text, 'ok Sarah Jones')
  assert.ok(!seen[1].includes('Sarah'))
  proxy.close()
  up.close()
})
