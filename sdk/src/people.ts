import type { Shield } from './shield.ts'

// Stand-ins: a made up person instead of a label, so the text reads like any
// other. Only names, emails and phone numbers get one. A made up amount would
// make the AI count wrong, and a made up key or wallet could be used by mistake.

// None of these are also ordinary words, because they are looked for in the answer.
const HER = 'Emma Julia Laura Hannah Nora Clara Alice Helena Sophie Marie Louise Ellen Diana Teresa Monica Audrey'.split(' ')
const HIM = 'Daniel Thomas Oliver Henrik Simon Martin Felix Oscar Lucas Philip Anton Victor Edgar Hugo Walter Leonard'.split(' ')
const ANY = 'Robin Alexis Jamie Taylor Morgan Avery Riley Quinn Jordan Casey Devon Kendall Rowan Emery Skyler Sidney'.split(' ')
const LAST = 'Clark Bennett Larsen Hughes Foster Watson Jensen Collins Murphy Sanders Reynolds Hoffman Lindgren Barnes Whitaker Ellison Dalton Pearson Holmes Vaughn Keller Norris Mercer Thornton'.split(' ')

const isHer = new Set('sarah anna maria emily emma olivia sophia isabella mia charlotte amelia jessica jennifer elizabeth linda barbara susan karen lisa nancy betty sandra ashley kimberly donna michelle carol amanda melissa deborah stephanie rebecca laura helen sharon cynthia kathleen amy angela anne ida freja mette lone hanne kirsten camilla louise katrine sofie julie rachel catherine heather diane julia victoria christina lauren grace natalie alice hannah nicole samantha katherine christine fatima aisha priya ingrid astrid eva elena marie clara nora'.split(' '))
const isHim = new Set('james robert john michael david william richard joseph thomas charles christopher daniel matthew anthony mark donald steven paul andrew joshua kenneth kevin brian george timothy ronald edward jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin scott brandon benjamin samuel gregory alexander patrick frank raymond jack dennis jerry tyler aaron jose adam nathan henry peter lars jens niels søren hans anders mads rasmus mikkel frederik magnus oliver noah liam lucas mohammed ahmed ali omar carlos juan luis miguel pedro ivan dmitri sergei hugo oscar felix simon martin tom bob mike dave steve'.split(' '))
/** These say nothing about who it is. */
const KEEP = new Set('mr mrs ms miss dr prof sir van von de del della der den la le da di dos bin ibn al el jr sr'.split(' '))

const WORD = /[\p{L}\p{M}'’-]+/gu
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** "SARAH" becomes "EMMA" and "sarah" becomes "emma". */
function likeCase(word: string, model: string): string {
  if (model.length > 1 && model === model.toUpperCase() && model !== model.toLowerCase()) return word.toUpperCase()
  return model === model.toLowerCase() ? word.toLowerCase() : word
}

export class People {
  private readonly shield: Shield
  /** Real word in lower case, and who stands in for it. */
  private readonly cast = new Map<string, string>()
  /** The way back. The key is in lower case. */
  private readonly real = new Map<string, string>()
  private readonly whole = new Map<string, string>()
  private phones = 0
  private seen = ''

  constructor(shield: Shield) {
    this.shield = shield
  }

  /** A name that is already in the text must not also be a stand-in. */
  meet(text: string): void {
    this.seen += ` ${text.toLowerCase()}`
  }

  private pick(from: string[]): string | null {
    return from.find((name) => !this.real.has(name.toLowerCase()) && !this.seen.includes(name.toLowerCase())) ?? null
  }

  private word(word: string, first: boolean): string | null {
    const key = word.toLowerCase()
    let name = this.cast.get(key) ?? null
    if (!name) {
      name = this.pick(!first ? LAST : isHer.has(key) ? HER : isHim.has(key) ? HIM : ANY)
      if (!name) return null
      this.cast.set(key, name)
      this.real.set(name.toLowerCase(), word)
    } else if (word !== key) this.real.set(name.toLowerCase(), word) // "Sarah" is a better way back than "sarah".
    return likeCase(name, word)
  }

  private name(value: string): string | null {
    let first = true
    let failed = false
    let initials = false
    const out = value.replace(WORD, (word) => {
      if (KEEP.has(word.toLowerCase())) return word
      const isFirst = first
      first = false
      if (word.length === 1) {
        initials = true
        return '\0'
      }
      const name = this.word(word, isFirst)
      if (!name) failed = true
      return name ?? word
    })
    if (failed) return null
    if (!initials) return out
    // "J. Miller" gets a whole first name, and is put back as a whole.
    const spare = this.pick(ANY)
    if (!spare) return null
    const full = out.replace(/\0\.?/, spare).replace(/\s*\0\.?/g, '')
    this.real.set(spare.toLowerCase(), value.split(/\s+/)[0])
    this.real.set(full.toLowerCase(), value)
    return full
  }

  /** The stand-in for one value, or null when it should stay a label. */
  standIn(kind: string, value: string): string | null {
    const key = `${kind} ${value}`
    const before = this.whole.get(key)
    if (before) return before
    let out: string | null = null
    if (kind === 'NAME') out = this.name(value)
    else if (kind === 'EMAIL') {
      const parts = value.split('@')[0].split(/[._\-+\d]+/).filter((p) => p.length > 1)
      const names = parts.map((part, i) => this.word(part, i === 0))
      if (parts.length && names.every(Boolean)) out = `${names.join('.').toLowerCase()}@example.com`
      if (out && this.real.has(out)) out = null
    } else if (kind === 'PHONE' && this.phones < 100) out = `555-01${String(this.phones++).padStart(2, '0')}` // Kept free for films and examples.
    if (!out) return null
    this.whole.set(key, out)
    if (kind !== 'NAME') this.real.set(out.toLowerCase(), value)
    return out
  }

  private pattern(): RegExp | null {
    if (!this.real.size) return null
    const all = [...this.real.keys()].sort((a, b) => b.length - a.length).map(escape)
    return new RegExp(`(?<![\\p{L}\\p{N}])(?:${all.join('|')})(?![\\p{L}\\p{N}])`, 'giu')
  }

  /** Puts the real people back. */
  restore(text: string): { text: string; count: number } {
    const pattern = this.pattern()
    let count = 0
    if (!pattern) return { text, count }
    const out = text.replace(pattern, (name) => {
      count++
      const value = this.real.get(name.toLowerCase()) as string
      return /[@\d\s]/.test(value) ? value : likeCase(value, name)
    })
    return { text: out, count }
  }
}
