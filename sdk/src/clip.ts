import { spawn } from 'node:child_process'
import { People } from './people.ts'
import type { Shield } from './shield.ts'

// Zlaude in your copy and paste. What you copy is hidden on the clipboard, and
// an answer you copy gets the real words back. Nothing is sent and nothing is
// saved: the list is in memory, and it is gone when you stop.

const LONG = /ZLAUDE_([A-Z]+)_(\d+)/g
/** Some AIs drop the brackets, or put a backslash in front of the line. */
const SHORT = /\\?\[?(?<![\p{L}\p{N}_])([A-Z]+)\\?_(\d+)(?![\p{L}\p{N}_])\\?\]?/gu

export type Change = { did: 'hid' | 'back'; text: string; count: number } | null

export class Clip {
  private readonly shield: Shield
  private readonly people: People | null

  constructor(shield: Shield, standIns = false) {
    this.shield = shield
    this.people = standIns ? new People(shield) : null
  }

  /** What the clipboard should hold instead, or null when it can stay as it is. */
  turn(text: string): Change {
    const back = this.restore(text)
    if (back.count > 0) return { did: 'back', ...back }
    const hidden = this.hide(text)
    return hidden.count > 0 ? { did: 'hid', ...hidden } : null
  }

  hide(text: string): { text: string; count: number } {
    this.people?.meet(text)
    let count = 0
    const out = this.shield.mask(text).replace(LONG, (label, kind: string, n: string) => {
      const value = this.shield.restore(label)
      if (value === label) return label
      count++
      return this.people?.standIn(kind, value) ?? `[${kind}_${n}]`
    })
    return { text: out, count }
  }

  restore(text: string): { text: string; count: number } {
    // People first, so a real name that comes back is never read as a stand-in.
    const first = this.people?.restore(text) ?? { text, count: 0 }
    let count = first.count
    const out = first.text.replace(SHORT, (found, kind: string, n: string) => {
      const label = `ZLAUDE_${kind}_${n}`
      const value = this.shield.restore(label)
      if (value === label) return found
      count++
      return value
    })
    return { text: out, count }
  }
}

/**
 * Runs in macOS' own script engine. It prints what was copied and waits for one
 * line back: the new text, or null. A password from a password manager is marked
 * as secret by that app, and is left alone so you can still log in with it.
 */
const WATCH = `
ObjC.import('AppKit')
function run(argv) {
  const board = argv[0] ? $.NSPasteboard.pasteboardWithName(argv[0]) : $.NSPasteboard.generalPasteboard
  const input = $.NSFileHandle.fileHandleWithStandardInput
  const output = $.NSFileHandle.fileHandleWithStandardOutput
  const say = (value) => output.writeData($(JSON.stringify(value) + '\\n').dataUsingEncoding($.NSUTF8StringEncoding))
  const answer = () => {
    const all = $.NSMutableData.data
    for (;;) {
      const part = input.availableData
      if (Number(part.length) === 0) return undefined
      all.appendData(part)
      const text = ObjC.unwrap($.NSString.alloc.initWithDataEncoding(all, $.NSUTF8StringEncoding))
      if (text && text.endsWith('\\n')) return JSON.parse(text)
    }
  }
  let last = Number(board.changeCount)
  say({ ready: true })
  for (;;) {
    $.NSThread.sleepForTimeInterval(0.08)
    const now = Number(board.changeCount)
    if (now === last) continue
    last = now
    const types = (ObjC.deepUnwrap(board.types) || []).join(' ')
    if (/ConcealedType|TransientType|com\\.agilebits/.test(types)) { say({ secret: true }); if (answer() === undefined) return; continue }
    const text = ObjC.unwrap(board.stringForType('public.utf8-plain-text'))
    if (!text) continue
    say({ text })
    const next = answer()
    if (next === undefined) return
    // Something newer was copied while we were reading. That one is next.
    if (next === null || Number(board.changeCount) !== last) continue
    board.clearContents
    board.setStringForType(next, 'public.utf8-plain-text')
    last = Number(board.changeCount)
  }
}`

type Seen = { ready?: true; secret?: true; text?: string }

/** Watches the clipboard until it is stopped. `board` is only for the tests. */
export function watch(clip: Clip, on: (event: 'ready' | 'secret' | 'same' | NonNullable<Change>) => void, board = ''): { stop(): void; done: Promise<number> } {
  const child = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', WATCH, board], { stdio: ['pipe', 'pipe', 'ignore'] })
  let rest = ''
  child.stdin.on('error', () => {})
  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (part: string) => {
    rest += part
    for (let end = rest.indexOf('\n'); end >= 0; end = rest.indexOf('\n')) {
      const seen = JSON.parse(rest.slice(0, end)) as Seen
      rest = rest.slice(end + 1)
      if (seen.ready) {
        on('ready')
        continue
      }
      const change = seen.text === undefined ? null : clip.turn(seen.text)
      child.stdin.write(`${JSON.stringify(change?.text ?? null)}\n`)
      on(seen.secret ? 'secret' : (change ?? 'same'))
    }
  })
  return { stop: () => void child.kill(), done: new Promise((resolve) => child.on('exit', (code) => resolve(code ?? 0)).on('error', () => resolve(1))) }
}
