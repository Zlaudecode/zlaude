'use client'

import { useState, type KeyboardEvent } from 'react'
import { CopyText } from './CopyText'

export type Sample = { name: string; code: string }

/** The same call in several languages. Arrow keys move between the tabs. */
export function CodeTabs({ samples, label }: { samples: Sample[]; label: string }) {
  const [active, setActive] = useState(0)
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const next = (active + step + samples.length) % samples.length
    setActive(next)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
  }
  return (
    <div className="border-[3px] border-ink bg-ink text-cream">
      <div className="flex items-stretch bg-paper text-ink">
        <div role="tablist" aria-label={label} onKeyDown={move} className="flex min-w-0 flex-1 overflow-x-auto">
          {samples.map((sample, i) => (
            <button
              key={sample.name}
              type="button"
              role="tab"
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`h-12 shrink-0 px-4 text-[15px] font-bold -outline-offset-4 sm:px-5 ${i === active ? 'bg-ink text-gold' : 'hover:bg-cream'}`}
            >
              {sample.name}
            </button>
          ))}
        </div>
        <CopyText text={samples[active].code} className="w-[88px] shrink-0 border-l-[3px] border-ink text-[15px] font-bold -outline-offset-4 hover:bg-cream" />
      </div>
      <pre role="tabpanel" tabIndex={0} aria-label={samples[active].name} className="overflow-x-auto px-5 py-6 font-mono text-[14px] leading-[1.65] -outline-offset-4 sm:px-7 sm:text-[15px]">
        {samples[active].code}
      </pre>
    </div>
  )
}
