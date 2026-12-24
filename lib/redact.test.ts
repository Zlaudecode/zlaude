import assert from 'node:assert/strict'
import { test } from 'node:test'
import { doubts, followEdit, hiddenAround, hideRange, holdPartial, pieces, Vault, type Overrides } from './redact.ts'

const hidden = (text: string) =>
  pieces(text)
    .filter((p) => p.kind)
    .map((p) => `${p.kind}:${p.text}`)

const cases: [string, string[]][] = [
  ['my name is Jonas Berg and I owe $14,200 on my Amex', ['NAME:Jonas Berg', 'AMOUNT:$14,200']],
  ['my ex sarah still has my keys', ['NAME:sarah']],
  ['My wife Hope left. I hope she comes back', ['NAME:Hope']],
  ['Will you help me? I will pay.', []],
  ['Mark owes me 5k', ['NAME:Mark', 'AMOUNT:5k']],
  ['mark this as done in may', []],
  ['I got 40 SOL and 2.5 ETH left', ['AMOUNT:40 SOL', 'AMOUNT:2.5 ETH']],
  ['send to 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU now', ['WALLET:7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU']],
  ['0x52908400098527886E0F7030069857D2E4169EE7', ['WALLET:0x52908400098527886E0F7030069857D2E4169EE7']],
  ['key sk-test-not-a-real-key-0001 ok', ['SECRET:sk-test-not-a-real-key-0001']],
  ['mail me at jo.berg+x@gmail.com or +45 22 33 44 55', ['EMAIL:jo.berg+x@gmail.com', 'PHONE:+45 22 33 44 55']],
  ['call (415) 555-2671', ['PHONE:(415) 555-2671']],
  ['card 4242 4242 4242 4242', ['ID:4242 4242 4242 4242']],
  ['I live in Copenhagen and work at Goldman Sachs', ['PLACE:Copenhagen', 'COMPANY:Goldman Sachs']],
  ['born 12/03/1991, ssn 123-45-6789', ['DATE:12/03/1991', 'ID:123-45-6789']],
  ['I live at 221 Baker Street', ['ADDRESS:221 Baker Street']],
  ['jeg bor på Nørrebrogade 44', ['ADDRESS:Nørrebrogade 44']],
  ["Jonas's mom called. jonas cried", ['NAME:Jonas', 'NAME:jonas']],
  ['Explain how zero knowledge proofs work in 3 steps', []],
  ['Write a python function that sorts a list of 100 numbers', []],
  ['What is the capital of France?', []],
  ['How do I lose 10 pounds in 2 months', ['AMOUNT:10 pounds']],
  ["I'm tired and I'm broke", []],
  ["I'm Kwabena and this is Priya", ['NAME:Kwabena', 'NAME:Priya']],
  [
    'legal winner thank year wave sausage worth useful legal winner thank yellow',
    ['SECRET:legal winner thank year wave sausage worth useful legal winner thank yellow'],
  ],
  ['ima ape into pepe and luna, my dev said the server dies', []],
  ['The function is called before the component renders', []],
  ['my boss Karen Whitfield fired me. whitfield is evil', ['NAME:Karen Whitfield']],
  ['Write an email to my landlord Tom Becker about the leak', ['NAME:Tom Becker']],
  ['I want to buy Bitcoin and Solana on Monday', []],
  ['Is New York better than Los Angeles?', []],
  ['Give me 5 name ideas for a coffee shop', []],
  ['follow @elonmusk', ['HANDLE:@elonmusk']],
]

for (const [text, expected] of cases) {
  test(text.slice(0, 60), () => assert.deepEqual(hidden(text), expected))
}

test('values never leave in the masked text and come back in the answer', () => {
  const vault = new Vault()
  const masked = vault.mask('I am Jonas Berg. Jonas Berg owes Sarah $900.')
  assert.equal(masked, 'I am [NAME_1]. [NAME_1] owes [NAME_2] [AMOUNT_1].')
  assert.equal(vault.restore('Hi [NAME_1], pay [NAME_2]. [NAME_9]'), 'Hi Jonas Berg, pay Sarah. [NAME_9]')
})

test('a tapped word goes black and a tapped bar comes back', () => {
  assert.deepEqual(
    pieces('the Foobar deal with Sarah', { foobar: true, sarah: false }).filter((p) => p.kind).map((p) => p.text),
    ['Foobar'],
  )
})

test('half a label is held back while streaming', () => {
  assert.equal(holdPartial('hello [NAM'), 'hello ')
  assert.equal(holdPartial('hello [NAME_1'), 'hello ')
  assert.equal(holdPartial('hello [NAME_1]'), 'hello [NAME_1]')
})

const black = (text: string, rules: Overrides) => pieces(text, rules).filter((p) => p.kind).map((p) => p.text)
const pick = (text: string, part: string, rules: Overrides = {}) => hideRange(text, text.indexOf(part), text.indexOf(part) + part.length, rules)

test('a highlighted passage goes black as one piece and comes back in the answer', () => {
  const text = 'I cheated on the exam (twice). What now?'
  const rules = pick(text, 'cheated on the exam (twice)')
  const vault = new Vault()
  assert.equal(vault.mask(text, rules), 'I [HIDDEN_1]. What now?')
  assert.equal(vault.restore('You [HIDDEN_1].'), 'You cheated on the exam (twice).')
})

test('half a word grows to the whole word', () => {
  assert.deepEqual(black('the Foobar deal is off', pick('the Foobar deal is off', 'oobar de')), ['Foobar deal'])
})

test('a highlight that cuts through a name takes the whole name', () => {
  const text = 'my ex Sarah Miller still owes me $4,200 today'
  const rules = pick(text, 'Miller still owes me $4')
  assert.deepEqual(black(text, rules), ['Sarah Miller still owes me $4,200'])
  assert.equal(new Vault().mask(text, rules), 'my ex [HIDDEN_1] today')
})

test('showing a passage again leaves the names in it black', () => {
  const text = 'tell Sarah I am leaving'
  const rules = pick(text, 'tell Sarah I am')
  const piece = hiddenAround(text, 6, 9, rules)
  assert.equal(piece?.rule, 'tell sarah i am')
  assert.deepEqual(black(text, {}), ['Sarah'])
})

test('editing inside a passage keeps it black', () => {
  let text = 'so i cheeted on the exam ok'
  let rules = pick(text, 'cheeted on the exam')
  for (const next of ['so i cheted on the exam ok', 'so i cheated on the exam ok', 'so i cheated on the big exam ok', 'so i cheated on the big exams ok']) {
    rules = followEdit(text, next, rules)
    text = next
  }
  assert.deepEqual(black(text, rules), ['cheated on the big exams'])
  assert.equal(Object.keys(rules).length, 1)
})

test('typing after a passage stays visible, and text before it can change', () => {
  let text = 'i lost the house'
  let rules = pick(text, 'lost the house')
  for (const next of ['i lost the house ', 'i lost the house a', 'i lost the house and', 'well i lost the house and']) {
    rules = followEdit(text, next, rules)
    text = next
  }
  assert.deepEqual(black(text, rules), ['lost the house'])
})

test('editing one copy of a word keeps the other copy black', () => {
  const rules = followEdit('foobar and foobar', 'foobar and foobars', { foobar: true })
  assert.deepEqual(black('foobar and foobars', rules), ['foobar', 'foobars'])
})

test('rubbing a passage out letter by letter leaves no rule behind', () => {
  let text = 'x a cat'
  let rules = pick(text, 'a cat')
  while (text.length > 2) {
    rules = followEdit(text, text.slice(0, -1), rules)
    text = text.slice(0, -1)
  }
  assert.deepEqual(rules, {})
})

test('letters that change length in lower case still match', () => {
  const text = 'İİ then the İzmir plan here'
  assert.deepEqual(black(text, pick(text, 'the İzmir plan')), ['the İzmir plan'])
})

/** Every one of these must be fully black. */
const HARD: [string, string[]][] = [
  ['text sarah jones. she still owes me $4,200', ['sarah jones', '4,200']],
  ['my boss is emma lindberg and she knows', ['emma lindberg']],
  ['i got fired from walmart yesterday and rent is 1450', ['walmart', '1450']],
  ['the wifi password is BlueHorse77 btw', ['BlueHorse77']],
  ['my son Theo goes to Lincoln Elementary School', ['Theo', 'Lincoln Elementary School']],
  ['jeg bor på Vesterbrogade 12, 3. th, 1620 København V', ['Vesterbrogade 12, 3. th', '1620 København V']],
  ['min chef Lone vil fyre mig, jeg tjener 38.000 kr om måneden', ['Lone', '38.000 kr']],
  ['flying from berlin to lagos on friday', ['berlin', 'lagos']],
  ['my wallet is jonas.sol and my site is hannahbakes.co.uk', ['jonas.sol', 'hannahbakes.co.uk']],
  ['postgres://admin:s3cret@db.host.com:5432/prod', ['postgres://admin:s3cret@db.host.com:5432/prod']],
  ['my gate code is 7731 and my cvv is 204', ['7731', '204']],
  ['55.6761, 12.5683 is where i hid it', ['55.6761, 12.5683']],
  ['i owe my dealer forty grand', ['forty grand']],
  ['my grandma Ruth left me 300,000', ['Ruth', '300,000']],
]
for (const [text, secrets] of HARD)
  test(`hides all of it: ${text.slice(0, 50)}`, () => {
    const seen = pieces(text).filter((p) => !p.kind).map((p) => p.text).join('\u0000')
    for (const secret of secrets) for (const word of secret.split(/[^\p{L}\d]+/u)) if (word.length > 2) assert.ok(!seen.includes(word), `${word} in ${seen}`)
  })

for (const text of ['my pin is not working', 'the password is wrong', 'i earn less than my friends', 'he paid 3 people', 'i work at night', 'the 2024 World Cup was fun', 'see app.tsx and node.js'])
  test(`leaves alone: ${text}`, () => assert.deepEqual(pieces(text).filter((p) => p.kind), []))

test('asks about what it is not sure of', () => {
  const asked = (text: string, rules = {}) => doubts(text, rules).map((d) => d.text)
  assert.deepEqual(asked("i'm a 34 year old nurse in manhattan"), ['34', 'nurse', 'manhattan'])
  assert.deepEqual(asked("i'm a 34 year old nurse in manhattan", { 34: true, nurse: true }), ['manhattan'])
  assert.deepEqual(asked('what is the capital of France?'), [])
  assert.deepEqual(asked('how old is the average nurse in London'), [])
})
