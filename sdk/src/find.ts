import data from '../../lib/names.json' with { type: 'json' }
import { detect, type Kind, type Span } from '../../lib/redact.ts'

/**
 * Decides what is private in a text. `text` is the same engine as the chat.
 * `code` is for coding agents: it adds rules for keys and .env files, and drops
 * the rules that hit ordinary code, like @types/node, Token.sol or $1.
 */
export type Mode = 'text' | 'code' | 'all'

/** Capitalized words that are both a first name and something you meet in a repo. */
const TECH = new Set(
  'ada alma amber angular ansible april astro august aurora babel basic bun carbon cassandra chai charm claude cloud clay coral crystal dart dash delta django echo eden elm ember emotion flask flux forest gatsby gemini grace grant hazel helm holly iris ivy jade jasmine java jenkins jest jordan julia june karma kit kotlin lambda laravel lua luna major mark mason maven max may mercury min misty nova olive page pascal penny perl phoenix pip prisma python queen rails ray react river robin rocky ruby rust sandy sass scala scout sequoia sierra skip sky stone summer sunny swift tailwind temple travis turbo unity val vercel victor vite vue wade will yarn zed zig zod user admin test dev root guest home main master owner author'.split(' '),
)

const NAMES = new Set(`${data.sure} ${data.maybe}`.split(' '))
const plain = (word: string) => word.toLowerCase().replace(/['’]s?$/, '')
/** Someone the writer knows. Then it is a name even when it is not in the list. */
const PERSON_BEFORE = /\b(?:my name is|my|his|her|our|their|min|mit|vores)\s(?:[\w'-]{2,14}\s){0,3}$/i

/** Addresses everybody uses. The agent needs to recognise them, and they say nothing about you. */
const PUBLIC = new Set(
  'So11111111111111111111111111111111111111112 TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'.split(' '),
)

const PLACEHOLDER = /^(?:x{3,}|\*{3,}|\.{3,}|your|my[-_]|example|sample|changeme|change[-_]me|placeholder|replace|insert|todo|dummy|fake|redacted|none|null|undefined|true|false|string|number|boolean|unknown|any|required|optional|secret|password|token|test$)/i
/** Code that reads a secret, not the secret itself. */
const IS_CODE = /^(?:process\.|import\.|os\.|env[.[(]|config[.[]|self\.|this\.|await\b|new\b|Deno\.|ENV\[|\$|\{|<|%|\(|\[|=>)|[(){};]|\$\{/
const plausible = (value: string) => value.length >= 6 && !PLACEHOLDER.test(value) && !IS_CODE.test(value) && !/^ZLAUDE_/.test(value)

/** Settings in a .env that say nothing about anybody. */
const DULL_SETTING =
  /^(?:true|false|yes|no|on|off|null|none|\d{1,5}|v?\d+(?:\.\d+)+\S*|development|production|staging|preview|testing|test|debug|info|warn|error|verbose|utf-?8|[a-z]{2}[-_][A-Z]{2}\S*|(?:https?:\/\/)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0)\S*|\.{0,2}\/\S*|~\/\S*)$/i

const SECRET_KEY = String.raw`[\w.-]*(?:passwo?r?d|passwd|passphrase|secret|token|api[_-]?key|apikey|private[_-]?key|access[_-]?key|auth[_-]?key|encryption[_-]?key|signing[_-]?key|credentials?|mnemonic|seed[_-]?phrase|webhook[_-]?url)[\w-]{0,20}`

const RULES: { kind: Kind; re: RegExp; ok?: (value: string, match: string) => boolean }[] = [
  // A Solana keypair file is a list of 64 numbers.
  { kind: 'SECRET', re: /(\[\s*(?:\d{1,3}\s*,\s*){63}\d{1,3}\s*\])/g },
  { kind: 'SECRET', re: /(-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$))/g },
  // user:password@host, whatever the protocol.
  { kind: 'SECRET', re: /\b([a-z][a-z\d+.-]{1,20}:\/\/[^\s:/@"'<>`]*:[^\s@/"'<>`]+@[^\s"'<>`)]+)/gi, ok: (v) => !/\$\{|\{\{|<[a-z]/i.test(v) },
  { kind: 'SECRET', re: /\b((?:sk|pk|rk)[-_](?:live|test|ant|proj|or)[-_][A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abeprs]-[A-Za-z0-9-]{10,}|glpat-[\w-]{16,}|hf_[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|npm_[A-Za-z0-9]{30,}|AIza[\w-]{30,}|(?:AKIA|ASIA)[A-Z0-9]{16}|SG\.[\w-]{16,}\.[\w-]{16,}|whsec_[A-Za-z0-9+/=]{16,}|re_[A-Za-z0-9_]{20,}|vcp_[A-Za-z0-9]{20,}|dop_v1_[a-f0-9]{40,}|shpat_[a-f0-9]{20,})/g },
  { kind: 'SECRET', re: /(?<![\w-])(eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{5,})/g },
  { kind: 'SECRET', re: /\b(?:Bearer|Basic)\s+([A-Za-z0-9+/_.=-]{16,})/g, ok: plausible },
  { kind: 'SECRET', re: /[?&](?:api[_-]?key|key|token|access_token|secret|sig|signature|auth|password)=([^\s&"'<>`)]{8,})/gi, ok: plausible },
  // A line in a .env, also when the agent's file reader has put a line number in front.
  { kind: 'SECRET', re: /^[ \t]*(?:\d+[ \t]*[→|:\t][ \t]*)?[+-]?[ \t]*(?:export[ \t]+)?[A-Z][A-Z\d_]{2,60}=["']?([^\s"'#][^\n"']{4,}?)["']?[ \t]*(?:#.*)?$/gm, ok: (v) => plausible(v) && !DULL_SETTING.test(v) && !DULL_SETTING.test(v.split(' ')[0]) && !/\$\(|`/.test(v) },
  // password: "...", apiKey = '...', "client_secret": "..."
  { kind: 'SECRET', re: new RegExp(String.raw`(?<![\w.-])["']?${SECRET_KEY}["']?\s{0,3}(?::|=|=>|:=)\s{0,3}["'\x60]([^"'\x60\n]{6,300})["'\x60]`, 'gi'), ok: (v, m) => plausible(v) && !settingWord(m, v) && !(/\s/.test(v) && !/^(?:[a-z]+ ){8,}[a-z]+$/.test(v)) },
  // password: hunter2, as in YAML. A digit is asked for, so "password: string" is left alone.
  { kind: 'SECRET', re: new RegExp(String.raw`(?<![\w.-])${SECRET_KEY}\s{0,3}[:=]\s{0,3}([^\s"'\x60,;(){}[\]<>]{6,200})(?=\s|$|,|;)`, 'gim'), ok: (v, m) => plausible(v) && /\d/.test(v) && !settingWord(m, v) && !/^[\d.]+$/.test(v) && !(v.length > 24 && /^[\w$]+$/.test(v) && !random(v)) && !/^[a-zA-Z_]+\.[a-zA-Z_.]+/.test(v) },
  { kind: 'SECRET', re: /\b(?:password|passcode|pass phrase|passphrase|pin(?: code)?|kodeord|adgangskode)\s+(?:is|was|er)\s+["'`]?([^\s"'`]{4,64})/gi, ok: (v) => /\d/.test(v) },
]

/** token: 'primary' is a setting. password: 'primary' is a password. */
const PASSWORD_KEY = /passw|passphrase|secret|mnemonic|seed/i
const VERSION = /^[\^~>=<v]*\d+(?:\.\d+)+/
const settingWord = (match: string, value: string) => !PASSWORD_KEY.test(match.slice(0, match.lastIndexOf(value))) && (/^[a-z]+(?:[-_ .:/][a-z]+)*$/i.test(value) || VERSION.test(value))
/** Checksums in a lockfile look like keys. */
const CHECKSUM = /\bsha\d{1,3}[-:][A-Za-z0-9+/=]{20,}/g

const digits = (value: string) => value.replace(/\D/g, '').length
/** Random text jumps between lower case, upper case and digits. Names of functions do not. */
function random(value: string): boolean {
  if (!/\d/.test(value) || !/[a-z]/.test(value) || !/[A-Z]/.test(value)) return false
  let jumps = 0
  const type = (c: string) => (/\d/.test(c) ? 0 : /[a-z]/.test(c) ? 1 : /[A-Z]/.test(c) ? 2 : 3)
  for (let i = 1; i < value.length; i++) if (type(value[i]) !== type(value[i - 1])) jumps++
  return digits(value) >= 2 && jumps / value.length > 0.35
}

const HASH_BEFORE = /(?:sha\d{1,3}[-:]|integrity["']?\s*[:=]\s*["']?|commit |index |checksum\S*\s*[:=]?\s*["']?|digest["']?\s*[:=]\s*["']?|@)$/i

/** Which finds from the chat engine also make sense in code. */
function fitsCode(text: string, span: Span): boolean {
  const value = text.slice(span.start, span.end)
  const before = text.slice(Math.max(0, span.start - 24), span.start)
  const next = text[span.end] ?? ''
  switch (span.kind) {
    case 'SECRET':
      if (/^(?:[a-z]+[\s,.\d):-]+){8,}[a-z]+$/i.test(value)) return true // a seed phrase
      if (HASH_BEFORE.test(before)) return false
      if (/^(?:0x)?[a-f\d]{64}$/i.test(value)) return true
      return /^[A-Za-z0-9_-]{20,}$/.test(value) && !/^[a-f\d-]+$/i.test(value) && random(value)
    case 'WALLET':
      if (PUBLIC.has(value)) return false
      if (/^0x[a-f\d]{40}$/i.test(value)) return !/^0x0+[a-f\d]?$/i.test(value) && !/^0x(.)\1+$/i.test(value)
      if (/\.(?:sol|eth|bnb|zec)$/i.test(value)) return /\.eth$/i.test(value) && next !== '.' && next !== '('
      if (/^(?:bc1|ltc1|zs1|u1|cosmos1|addr1|tb1)/.test(value)) return true
      return !HASH_BEFORE.test(before) && random(value)
    case 'EMAIL':
      return /@/.test(value) && !/@(?:example|test|localhost|users\.noreply)\b|^(?:git|noreply|no-reply)@|\.(?:png|jpe?g|svg|webp|gif|js|ts|css)$/i.test(value)
    case 'PHONE':
      return digits(value) <= 15 && (/^\+\d[\d ().-]{8,}$/.test(value) ? /[ ().-]/.test(value) || !/(?:^|\n)$/.test(before) : /^\(?\d{3}\)?[ -]\d{3}-\d{4}$/.test(value) || /(?:call|phone|mobile|tlf|telefon|number)\W{0,14}$/i.test(before))
    case 'AMOUNT':
      // $1 and $12 are arguments in a script.
      return /^(?:US\$|[$€£¥₹₿])/.test(value) ? digits(value) >= 3 || /[km]$/i.test(value) || /[€£¥₹₿]/.test(value) : /(?:[€£¥]|\p{L}{2,})$/u.test(value) && digits(value) >= 2 && !/(?:million|billion|thousand|mio|TON|ADA|k)$/.test(value)
    case 'ID':
      return /^\d{3}-\d{2}-\d{4}$/.test(value) || /^\d{6}-\d{4}$/.test(value) || (/^[3-6]\d{3}(?:[ -]?\d){9,15}$/.test(value) && digits(value) >= 14) || /^[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,}/.test(value)
    case 'ADDRESS':
      return /\p{L}{3,}/u.test(value) && /\d/.test(value) && !/^\d{4,5} /.test(value)
    case 'NAME': {
      const first = value.split(/\s+/)[0]
      if (!value.split(/\s+/).some((w) => NAMES.has(plain(w))) && !PERSON_BEFORE.test(before)) return false
      if (/^[a-z]/.test(value) || value === value.toUpperCase()) return false
      if (TECH.has(first.toLowerCase()) && !/\s\p{Lu}/u.test(value)) return false
      // Alice.greet(), <Alice, Alice/ and new Alice( are things in the program.
      return !/[\w$<@#/\\.-]$/.test(before) && !/^[\w(<:/\\=[-]/.test(next) && !(next === '.' && /\w/.test(text[span.end + 1] ?? '')) && !/\b(?:class|new|interface|type|import|function|const|let|var|extends|enum|struct|from)\s+(?:\{\s*)?$/.test(before)
    }
    default:
      return false
  }
}

/** Everything private in a text, in order and without overlaps. */
export function find(source: string, mode: Mode = 'code'): Span[] {
  if (mode === 'text') return detect(source)
  const text = source.replace(CHECKSUM, (sum) => ' '.repeat(sum.length))
  const spans: Span[] = []
  const add = (start: number, end: number, kind: Kind) => {
    if (end > start && !spans.some((s) => start < s.end && end > s.start)) spans.push({ start, end, kind })
  }
  for (const { kind, re, ok } of RULES) {
    for (const match of text.matchAll(re)) {
      const value = match[1]
      if (ok && !ok(value, match[0])) continue
      const start = match.index + match[0].lastIndexOf(value)
      add(start, start + value.length, kind)
    }
  }
  // The chat engine reads a message at a time. Long files go through it in pieces that end at a line.
  for (let at = 0; at < text.length; ) {
    let end = Math.min(text.length, at + 12_000)
    if (end < text.length) {
      const line = text.lastIndexOf('\n', end)
      if (line > at) end = line + 1
    }
    const part = text.slice(at, end)
    for (const span of detect(part)) if (mode === 'all' || fitsCode(part, span)) add(at + span.start, at + span.end, span.kind)
    at = end
  }
  return spans.sort((a, b) => a.start - b.start)
}
