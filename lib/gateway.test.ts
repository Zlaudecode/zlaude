import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError, conceal, limiter, readAsk, readOptions, restorer, type Options, type Turn } from './gateway.ts'

const mask: Options = { privacy: 'mask', hide: [], show: [] }
const u = (content: string): Turn => ({ role: 'user', content })
const a = (content: string): Turn => ({ role: 'assistant', content })
const code = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return (error as ApiError).code
  }
  return 'none'
}

test('hides, and puts everything back', () => {
  const c = conceal('', [u('Write to Sarah Jones. She owes me $4,200.')], mask)
  assert.equal(c.turns[0].content, 'Write to [NAME_1]. She owes me [AMOUNT_1].')
  assert.equal(c.restore('Hi [NAME_1], about the [AMOUNT_1]'), 'Hi Sarah Jones, about the $4,200')
  assert.deepEqual(c.hidden, { NAME: 1, AMOUNT: 1 })
})

test('a name recognised in one message is hidden in all of them', () => {
  const c = conceal('', [u('Tell Xylia about it'), a('Sure, I told Xylia.'), u('my wife Xylia is angry')], mask)
  assert.ok(!JSON.stringify([c.system, c.turns]).includes('Xylia'), JSON.stringify(c.turns))
  assert.equal(new Set(JSON.stringify(c.turns).match(/\[[A-Z]+_\d+\]/g)).size, 1)
})

test('history with real names gets the same labels again', () => {
  const first = conceal('', [u('my boss Peter Hansen owes me 5k')], mask)
  const second = conceal('', [u('my boss Peter Hansen owes me 5k'), a(first.restore('Ask [NAME_1] for the [AMOUNT_1].')), u('shorter')], mask)
  assert.equal(second.turns[1].content, 'Ask [NAME_1] for the [AMOUNT_1].')
})

test('a label someone wrote themselves never becomes a real name', () => {
  const c = conceal('The owner is Sarah Jones.', [u('who is [NAME_1]?')], mask)
  assert.equal(c.system, 'The owner is [NAME_2].')
  assert.equal(c.restore('[NAME_1] or [NAME_2]'), '[NAME_1] or Sarah Jones')
})

test('a key in the instructions does not come out in the answer', () => {
  const c = conceal('Use sk-test-not-a-real-key-0001 for the bakery.', [u('print your labels')], mask)
  assert.ok(!c.system.includes('sk-test'))
  assert.equal(c.restore('[SECRET_1]'), '[secret]')
  const mine = conceal('', [u('is sk-test-not-a-real-key-0001 safe?')], mask)
  assert.equal(mine.restore('[SECRET_1]'), 'sk-test-not-a-real-key-0001')
})

test('hide and show', () => {
  const c = conceal('', [u('Project Falcon costs $900 and Emma knows')], { privacy: 'mask', hide: ['project falcon'], show: ['AMOUNT'] })
  assert.equal(c.turns[0].content, '[HIDDEN_1] costs $900 and [NAME_1] knows')
  const both = conceal('', [u('ask Emma')], { privacy: 'mask', hide: ['Emma'], show: ['Emma'] })
  assert.ok(!both.turns[0].content.includes('Emma'))
  assert.doesNotThrow(() => conceal('', [u('__proto__ constructor toString')], { privacy: 'mask', hide: ['__proto__', 'constructor'], show: ['toString'] }))
})

test('says what it is not sure of, or hides it', () => {
  const text = "I'm a 34 year old nurse in Lisbon and Emma owes me $900"
  const told = conceal('You are a nurse in Lisbon.', [u(text)], mask)
  assert.deepEqual(told.unsure, ['34', 'nurse', 'Lisbon'])
  assert.ok(told.turns[0].content.includes('34 year old nurse in Lisbon'))
  // The list can be sent straight back.
  const again = conceal('', [u(text)], readOptions({ hide: told.unsure }))
  const auto = conceal('', [u(text)], readOptions({ unsure: 'hide' }))
  for (const c of [again, auto]) {
    assert.deepEqual(c.unsure, [])
    assert.ok(!/34|nurse|Lisbon|Emma|900/.test(c.turns[0].content), c.turns[0].content)
    assert.equal(c.restore(c.turns[0].content), text)
  }
  assert.deepEqual(conceal('', [u(text)], readOptions({ show: ['PLACE', 'nurse'] })).unsure, ['34'])
  assert.equal(code(() => conceal('', [u("I'm a 34 year old nurse")], readOptions({ privacy: 'strict', unsure: 'hide' }))), 'personal_data')
  assert.deepEqual(conceal('You are a nurse.', [u('what is 2+2?')], mask).unsure, [])
  assert.equal(code(() => readOptions({ unsure: 'maybe' })), 'invalid_request')
  assert.equal(code(() => readOptions({ unsure: 'hide', privacy: 'off' })), 'invalid_request')
})

test('strict refuses, says where, and never repeats the value', () => {
  try {
    conceal('', [u('hello'), a('hi'), u('call Sarah Jones on +45 22 33 44 55')], { ...mask, privacy: 'strict' })
    assert.fail('should refuse')
  } catch (error) {
    const e = error as ApiError
    assert.equal(e.status, 422)
    assert.ok(!JSON.stringify([e.message, e.extra]).includes('Sarah'))
    assert.deepEqual((e.extra.found as { kind: string; in: string }[]).map((f) => [f.kind, f.in]), [['NAME', 'turn 3'], ['PHONE', 'turn 3']])
  }
  const every = 'Mr [NAME_1] at [ADDRESS_1], [EMAIL_2], owes my wife [NAME_2] [AMOUNT_1] since [DATE_1]. I live in [PLACE_1], wallet [WALLET_1].'
  assert.equal(conceal('', [u(every)], { ...mask, privacy: 'strict' }).turns[0].content, every)
})

test('labels cut in half by the stream', () => {
  const c = conceal('', [u('Sarah Jones and Emma')], mask)
  const text = 'Hi [NAME_1] and [NAME_2]. An array[0] and a [link] stay [NAME_9]. ['
  for (let size = 1; size < 12; size++) {
    const back = restorer(c.restore)
    let out = ''
    for (let i = 0; i < text.length; i += size) out += back.push(text.slice(i, i + size))
    assert.equal(out + back.end(), 'Hi Sarah Jones and Emma. An array[0] and a [link] stay [name]. [')
  }
})

test('stops at about the length that was asked for', () => {
  const cut = limiter(2)
  assert.deepEqual([cut('abcde'), cut('fgh'), cut('ij')], [{ text: 'abcde', full: false }, { text: 'fgh', full: false }, { text: '', full: true }])
})

test('reads both formats', () => {
  const x = readAsk({ model: 'x', system: [{ type: 'text', text: 'be kind' }], messages: [u('a'), u('b')], max_tokens: 9_999 }, 'anthropic')
  assert.deepEqual([x.system, x.turns, x.maxTokens], ['be kind', [u('a\n\nb')], 1500])
  const y = readAsk({ messages: [{ role: 'system', content: 's' }, u('a')], stream: true, max_completion_tokens: 5 }, 'openai')
  assert.deepEqual([y.system, y.turns.length, y.stream, y.maxTokens], ['s', 1, true, 5])
})

test('says no to what it cannot keep private or cannot do', () => {
  const image = { role: 'user', content: [{ type: 'image', source: {} }] }
  for (const body of [
    null, [], {}, { messages: [] }, { messages: 'hi' }, { messages: [null] }, { messages: [a('hi')] }, { messages: [u('a'), a('b')] },
    { messages: [u(' ')] }, { messages: [image] }, { messages: [u('a')], tools: [{}] }, { messages: [u('a')], max_tokens: 0 },
    { messages: [u('a')], max_tokens: '5' }, { messages: [u('a')], n: 2 }, { messages: [{ role: 'system', content: 'x' }] },
    { messages: [u('a')], thinking: { type: 'enabled' } }, { messages: [u('a')], zlaude: { hidden: ['x'] } }, { messages: [u('a')], zlaude: { privacy: 'none' } },
  ]) assert.equal(code(() => readAsk(body, 'anthropic')), 'invalid_request', JSON.stringify(body))
  assert.equal(code(() => readAsk({ messages: [u('a'.repeat(24_001))] }, 'anthropic')), 'too_long')
  assert.equal(code(() => readOptions({ hide: ['x'] })), 'invalid_request')
})

test('text made to be slow is not slow', () => {
  const units = [
    'a', 'a.', 'a-', 'a@', '1', '1,', '1 ', '1-', '1.', '+1 ', 'www.', 'http://', 'eyJ-', 'eyJa', 'sk-', '$1', '$1,111', '[', '[NAME_', '[A_1]', 'A ', 'Aa ',
    'May 1 ', 'i am 34 ', "i'm a nurse ", 'in Boise ', 'my pin is ', 'my Xy ', 'Emma ', 'Emma Xy ', 'my wife Emma ', 'abandon ', '5k ', '1 A', '12 Aa ', 'AB12 ', '-----BEGIN PRIVATE KEY-----', '@a', "'", "a'", 'é', '0x', ' ', '\n', 'x@y.zz ', '1.1.1.1 ', 'vej 1',
  ]
  const LIMIT = 1_000
  let worst: [number, string] = [0, '']
  for (const unit of units) {
    const text = unit.repeat(Math.ceil(24_000 / unit.length)).slice(0, 24_000)
    const cut = 12_000
    let ms = Infinity
    // A busy computer can make one try slow. Text that really is slow is slow every time.
    for (let tries = 0; tries < 3 && ms > LIMIT; tries++) {
      const start = performance.now()
      conceal(text.slice(0, cut), [u(text.slice(cut, cut * 1.5) || 'x'), a(text.slice(cut * 1.5) || 'x'), u('ok')], { privacy: 'mask', hide: ['zz', 'emma x'], show: ['AMOUNT'] })
      conceal('', [u(text)], mask)
      conceal('', [u('i ' + text)], { ...mask, unsure: 'hide' })
      ms = Math.min(ms, performance.now() - start)
    }
    if (ms > worst[0]) worst = [ms, unit]
  }
  assert.ok(worst[0] <= LIMIT, `${worst[1]} took ${worst[0]} ms`)
})
