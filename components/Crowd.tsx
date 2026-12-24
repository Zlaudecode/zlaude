'use client'

import { useState } from 'react'
import { Mascot } from './Mascot'

const ANSWERS = ['nope.', 'not him.', 'could be anyone.', 'nice try.', 'still nobody.', 'who?', 'wrong one.']
const ROWS = [7, 8]

/** A crowd where everyone looks the same. Try to find the one that is you. */
export function Crowd() {
  const [picked, setPicked] = useState<{ id: string; turn: number } | null>(null)
  return (
    <div className="relative h-[clamp(250px,34vw,470px)] overflow-hidden" role="group" aria-label="A crowd of identical characters">
      {ROWS.map((count, row) => (
        <div
          key={row}
          className="absolute left-1/2 flex -translate-x-1/2"
          style={{ bottom: row === 0 ? '34%' : '-9%' }}
        >
          {Array.from({ length: count }, (_, i) => {
            const id = `${row}-${i}`
            const on = picked?.id === id
            return (
              <button
                key={id}
                type="button"
                tabIndex={row === 1 && i > 1 && i < 6 ? 0 : -1}
                aria-label="Is this one you?"
                onClick={() => setPicked((p) => ({ id, turn: (p?.turn ?? -1) + 1 }))}
                className="relative -mx-[1.1vw] w-[clamp(104px,15.5vw,224px)] shrink-0"
                style={{ marginTop: `${((i * 37 + row * 13) % 5) * 5}px` }}
              >
                {on && (
                  <span role="status" className="absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap bg-ink px-3 py-1.5 text-[15px] font-bold text-cream">
                    {ANSWERS[picked.turn % ANSWERS.length]}
                  </span>
                )}
                <span key={on ? picked.turn : 'rest'} className={`block ${on ? 'hop' : 'transition-transform duration-200 ease-out hover:-translate-y-2'}`}>
                  <Mascot covered coin={(i + row) % 3 === 0} className="w-full" />
                </span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
