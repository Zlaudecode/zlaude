import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { Clip, watch } from '../src/clip.ts'
import { Shield } from '../src/shield.ts'

const KEY = 'sk-' + 'ant-api03-Zk3mQ9xLw2Rt7Yb1Nc8Vd5'
const LETTER = 'Write to Sarah Miller about the $4,200 she owes me. Her mail is sarah.miller@acme.io and her phone is +45 22 33 44 55. Sarah is nice.'
const make = (standIns = false) => new Clip(new Shield({ mode: 'all' }), standIns)

test('labels: private things go, and come back exactly', () => {
  const clip = make()
  const out = clip.turn(LETTER)
  assert.equal(out?.did, 'hid')
  for (const v of ['Sarah', 'Miller', '4,200', 'acme', '22 33']) assert.ok(!out?.text.includes(v), `${v} in ${out?.text}`)
  assert.deepEqual(clip.turn(out?.text as string), { did: 'back', text: LETTER, count: out?.count })
})

test('labels: comes back when the AI drops the brackets or escapes the line', () => {
  const clip = make()
  clip.turn('Sarah Miller owes me $4,200')
  assert.equal(clip.turn('Dear NAME_1, about the [AMOUNT\\_1].')?.text, 'Dear Sarah Miller, about the $4,200.')
  // A label we never gave out belongs to someone else.
  assert.equal(clip.turn('set COLUMN_1 and [NAME_9]'), null)
})

test('hides the .env too, and leaves plain text alone', () => {
  const clip = make()
  assert.equal(clip.turn(`STRIPE_KEY=${KEY}\nPORT=3000`)?.text, 'STRIPE_KEY=[SECRET_1]\nPORT=3000')
  assert.equal(clip.turn('the weather is nice today'), null)
})

test('stand-ins: the same person all the way through', () => {
  const clip = make(true)
  const out = clip.turn(LETTER)?.text as string
  assert.match(out, /^Write to Emma Clark about the \[AMOUNT_1\] she owes me\. Her mail is emma\.clark@example\.com and her phone is 555-0100\. Emma is nice\.$/)
  assert.equal(clip.turn(out)?.text, LETTER)
  assert.equal(clip.turn('Hi EMMA, best to the Clark family')?.text, 'Hi SARAH, best to the Miller family')
})

test('stand-ins: never someone who is already in the text, and never for a key or an amount', () => {
  const clip = make(true)
  const text = `Emma Stone and Sarah Miller share ${KEY} and $900`
  const out = clip.turn(text)?.text as string
  for (const v of ['Emma', 'Stone', 'Sarah', 'Miller', KEY, '900']) assert.ok(!out.includes(v), `${v} in ${out}`)
  assert.match(out, /\[SECRET_1\] and \[AMOUNT_1\]$/)
  assert.equal(clip.turn(out)?.text, text)
})

test('watches a real clipboard', { skip: process.platform !== 'darwin' && 'only on a Mac' }, async () => {
  // A clipboard with its own name, so the one you use is not touched.
  const board = `zlaude-test-${process.pid}`
  const js = (code: string) => execFileSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', `ObjC.import('AppKit'); const b = $.NSPasteboard.pasteboardWithName('${board}'); ${code}`], { encoding: 'utf8' }).trim()
  const copy = (text: string, type = '') => js(`b.clearContents; b.setStringForType(${JSON.stringify(text)}, 'public.utf8-plain-text'); ${type && `b.setStringForType('', '${type}');`} 1`)
  const read = () => js(`ObjC.unwrap(b.stringForType('public.utf8-plain-text'))`)
  const events: string[] = []
  let wake = () => {}
  const until = async (n: number) => {
    while (events.length < n) await new Promise<void>((resolve) => (wake = resolve))
  }
  const watcher = watch(make(), (e) => (events.push(typeof e === 'string' ? e : e.did), wake()), board)
  try {
    await until(1)
    copy('Søren Kierkegaard owes Sarah Miller $4,200 🎁\nsecond line')
    await until(2)
    await new Promise((resolve) => setTimeout(resolve, 200))
    const hidden = read()
    assert.ok(!/Sarah|Miller|4,200/.test(hidden) && hidden.includes('🎁\nsecond line'), hidden)
    copy(hidden)
    await until(3)
    await new Promise((resolve) => setTimeout(resolve, 200))
    assert.equal(read(), 'Søren Kierkegaard owes Sarah Miller $4,200 🎁\nsecond line')
    copy('Sarah Miller', 'org.nspasteboard.ConcealedType')
    await until(4)
    assert.equal(read(), 'Sarah Miller')
    assert.deepEqual(events, ['ready', 'hid', 'back', 'secret'])
  } finally {
    watcher.stop()
    await watcher.done
    js('b.releaseGlobally; 1')
  }
})
