'use client'

import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Mascot } from './Mascot'

type Viewer = { id: string; name: string; sees: boolean; ip: string; keeps: string; face: ReactNode }

/** You, with a paper bag over your head. */
export function BagHead() {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      <path d="M52 34 L134 28 L160 44 L156 150 L142 146 L128 154 L112 146 L96 154 L80 146 L64 153 L46 146Z" fill="#d9b98a" stroke="#0b0b0a" strokeWidth="8" strokeLinejoin="round" />
      <path d="M134 28 L128 150" stroke="#0b0b0a" strokeWidth="6" />
      <ellipse cx="76" cy="88" rx="9" ry="13" fill="#0b0b0a" />
      <ellipse cx="108" cy="86" rx="9" ry="13" fill="#0b0b0a" />
      <path d="M58 158 C40 170 36 184 36 196 H160 C160 180 154 168 140 158" fill="none" stroke="#0b0b0a" strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}

/** The line in the middle: a plug with eyes. */
function Plug() {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      <path d="M74 26 V62 M126 26 V62" stroke="#0b0b0a" strokeWidth="13" strokeLinecap="round" />
      <path d="M48 60 H152 V108 C152 140 130 156 100 156 C70 156 48 140 48 108Z" fill="#fff" stroke="#0b0b0a" strokeWidth="8" strokeLinejoin="round" />
      <path d="M100 156 C100 178 118 176 118 196" fill="none" stroke="#0b0b0a" strokeWidth="11" strokeLinecap="round" />
      <circle cx="82" cy="98" r="8" fill="#0b0b0a" />
      <circle cx="118" cy="98" r="8" fill="#0b0b0a" />
      <path d="M88 124 H112" stroke="#0b0b0a" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

const VIEWERS: Viewer[] = [
  { id: 'you', name: 'You', sees: true, ip: 'It is yours', keeps: 'In this tab until you close it', face: <BagHead /> },
  { id: 'zlaude', name: 'Zlaude', sees: false, ip: 'Sees it, like every website', keeps: 'Nothing you wrote', face: <Mascot covered className="h-full w-full" /> },
  { id: 'relay', name: 'The relay', sees: false, ip: 'Sees our server, not you', keeps: 'The black version, up to 2 months', face: <Plug /> },
  { id: 'claude', name: 'Claude', sees: false, ip: 'Sees nothing', keeps: "The black version, under Anthropic's rules", face: <Mascot bar={false} coin={false} className="h-full w-full" /> },
]

/** Pick someone on the way to Claude and read your letter with their eyes. */
export function LookThrough() {
  const [at, setAt] = useState(0)
  const viewer = VIEWERS[at]

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (at + step + VIEWERS.length) % VIEWERS.length
    setAt(next)
    event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }

  const secret = (text: string) => (
    <span className="letter-secret" data-hidden={!viewer.sees}>
      <span aria-hidden={!viewer.sees}>{text}</span>
      {!viewer.sees && <span className="sr-only">hidden</span>}
    </span>
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
      <div role="tablist" aria-label="Who is reading" onKeyDown={onKeyDown} className="grid grid-cols-4 gap-2 sm:gap-4 lg:grid-cols-2">
        {VIEWERS.map((v, i) => (
          <button
            key={v.id}
            id={`viewer-${v.id}`}
            role="tab"
            type="button"
            aria-selected={i === at}
            aria-controls="letter"
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            className={`group flex flex-col items-center border-[3px] border-ink p-2 transition-colors sm:p-4 ${i === at ? 'bg-gold' : 'bg-paper hover:bg-gold/35'}`}
          >
            <span className="aspect-square w-full max-w-[150px] transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-105">{v.face}</span>
            <span className="mt-2 text-[14px] font-bold sm:text-[18px]">{v.name}</span>
          </button>
        ))}
      </div>

      <div id="letter" role="tabpanel" aria-labelledby={`viewer-${viewer.id}`} className="flex flex-col border-[3px] border-ink bg-paper">
        <p className="flex-1 p-6 text-[clamp(22px,2.5vw,32px)] font-medium leading-[1.4] tracking-[-0.015em] sm:p-9">
          my ex {secret('Sarah Miller')} still owes me {secret('$4,200')} and i&apos;m too embarrassed to ask. write her a text. she can pay me at{' '}
          {secret('7xKXtg2CW87d97')}
        </p>
        <dl className="grid grid-cols-[minmax(0,1fr)] border-t-[3px] border-ink sm:grid-cols-2">
          <div className="border-b-[3px] border-ink px-6 py-4 sm:border-b-0 sm:border-r-[3px] sm:px-9">
            <dt className="text-[14px] text-dim">Your IP address</dt>
            <dd className="font-semibold">{viewer.ip}</dd>
          </div>
          <div className="px-6 py-4 sm:px-9">
            <dt className="text-[14px] text-dim">What is kept</dt>
            <dd className="font-semibold">{viewer.keeps}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
