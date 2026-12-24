'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { stashDraft } from '@/lib/draft'
import { followEdit, pieces, type Overrides } from '@/lib/redact'
import { Mascot } from './Mascot'
import { ClaudeView, RedactField, Unsure } from './Redaction'

const EXAMPLE =
  "my ex Sarah Miller still owes me $4,200 and I'm too embarrassed to ask. write her a text. she can pay me in SOL at 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"

/** The real engine, on the front page. Types an example until the visitor takes over. */
export function HeroDemo({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [auto, setAuto] = useState(true)
  const [overrides, setOverrides] = useState<Overrides>({})
  const [covered, setCovered] = useState(false)
  const [hops, setHops] = useState(0)
  const found = useRef(0)
  const lift = useRef(0)

  /** The bar drops for every new secret, and lifts again while you write ordinary words. */
  const update = useCallback((next: string, rules: Overrides = {}) => {
    setText(next)
    const parts = pieces(next, rules)
    const count = parts.filter((p) => p.kind).length
    if (count > found.current) {
      setCovered(true)
      clearTimeout(lift.current)
      if (!parts.at(-1)?.kind || next.length < EXAMPLE.length) lift.current = window.setTimeout(() => setCovered(false), 1500)
    } else if (count === 0) setCovered(false)
    found.current = count
  }, [])

  useEffect(() => () => clearTimeout(lift.current), [])

  useEffect(() => {
    if (!auto) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let at = still ? EXAMPLE.length - 1 : 0
    let timer = 0
    const step = () => {
      // The wallet is pasted in one go, like a person would.
      at = EXAMPLE.slice(at).startsWith('7xKX') ? EXAMPLE.length : at + 1
      update(EXAMPLE.slice(0, at))
      if (at < EXAMPLE.length) timer = window.setTimeout(step, 26)
    }
    timer = window.setTimeout(step, still ? 0 : 700)
    return () => clearTimeout(timer)
  }, [auto, update])

  const takeOver = () => {
    if (!auto) return
    setAuto(false)
    update('')
  }

  const change = (value: string, rules: Overrides) => {
    setAuto(false)
    setOverrides(rules)
    update(value, rules)
  }

  const send = () => {
    if (!text.trim()) return
    stashDraft(text, overrides)
    router.push('/chat')
  }

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] items-end gap-x-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="md:pb-12">{children}</div>
        <button
          type="button"
          aria-label="Cover or uncover its eyes"
          onClick={() => {
            clearTimeout(lift.current)
            setCovered((v) => !v)
            setHops((n) => n + 1)
          }}
          className="relative z-10 -mb-[6px] ml-auto mr-2 mt-2 block w-[44%] max-w-[440px] md:mr-0 md:mt-0 md:w-full"
        >
          <span key={hops} className={`block ${hops ? 'hop' : ''}`}>
            <Mascot covered={covered} className="w-full" />
          </span>
        </button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] border-[3px] border-ink bg-paper md:grid-cols-2">
      <div className="flex min-h-[250px] flex-col border-b-[3px] border-ink p-5 sm:p-7 md:min-h-[290px] md:border-b-0 md:border-r-[3px]">
        <p className="mb-3 text-[14px] font-medium text-dim">You type</p>
        <RedactField
          value={text}
          onChange={(value) => change(value, followEdit(text, value, overrides))}
          onOverrides={(rules) => change(text, rules)}
          onFocus={takeOver}
          onSubmit={send}
          overrides={overrides}
          label="Try it. Type something private."
          placeholder={auto ? undefined : 'Type something with a name in it'}
          className="min-h-[7.5em] flex-1 text-[19px] leading-[1.55] sm:text-[21px]"
          maxLength={2000}
        />
      </div>
      <div className="flex min-h-[250px] flex-col p-5 sm:p-7 md:min-h-[290px]">
        <p className="mb-3 text-[14px] font-medium text-dim">Claude gets</p>
        <ClaudeView
          text={text}
          overrides={overrides}
          onOverrides={(rules) => change(text, rules)}
          className="flex-1 text-[19px] leading-[1.55] sm:text-[21px]"
        />
        <Unsure text={text} overrides={overrides} onOverrides={(rules) => change(text, rules)} className="mt-5" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] leading-snug">
            Want to make something private? <strong className="whitespace-nowrap bg-gold px-1 font-bold">Highlight it.</strong>
          </p>
          <button
            type="button"
            onClick={send}
            className="inline-flex h-11 items-center bg-clay px-5 text-[15px] font-bold transition-transform duration-200 ease-out hover:-translate-y-0.5"
          >
            Take it to the chat
          </button>
        </div>
      </div>
      </div>
    </>
  )
}
