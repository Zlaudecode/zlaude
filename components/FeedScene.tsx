'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Mascot } from './Mascot'

/** What people hand over. The second part is the part that says who they are. */
const PAPERS = [
  ['i lost', '40 SOL'],
  ['my ex', 'Emma'],
  ['i owe', '$23,000'],
  ['my doctor,', 'Dr. Lind'],
  ['my wallet', '7xKX…AsU'],
]

/** Everyone walks up and feeds it their life. Until you cover its eyes. */
export function FeedScene() {
  const [dark, setDark] = useState(false)
  return (
    <div className="feed relative overflow-hidden" data-dark={dark}>
      <div className="relative h-[60cqw] max-h-[560px] min-h-[330px]">
        <div className="feed-queue absolute bottom-[8%] left-0 w-[67cqw] overflow-hidden">
          <div className="feed-line flex w-max">
            {[0, 1, 2, 3].map((n) => (
              <Image
                key={n}
                src="/line.webp"
                width={850}
                height={420}
                alt=""
                unoptimized
                className="feed-steps h-[clamp(120px,19cqw,230px)] w-auto max-w-none"
              />
            ))}
          </div>
        </div>

        <div className="feed-eater absolute bottom-[4%] right-[-2cqw] w-[clamp(210px,40cqw,500px)] sm:right-[3cqw]">
          <Mascot mouth="open" covered={dark} bar={dark} coin={false} outline="#fff6e6" className="w-full" />
        </div>

        <div aria-hidden="true" className="absolute bottom-[26%] left-[34cqw] sm:bottom-[34%] sm:left-[38cqw]">
          {PAPERS.map(([lead, secret], i) => (
            <span
              key={secret}
              className="feed-paper absolute whitespace-nowrap border-2 border-ink bg-cream px-2 py-1 text-[clamp(11px,1.5cqw,19px)] sm:border-[3px] sm:px-3 sm:py-2 font-semibold leading-tight text-ink outline-1 outline-cream"
              style={{ '--i': i } as React.CSSProperties}
            >
              {lead} <span className="secret">{secret}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex justify-center pb-2 pt-6">
        <button
          type="button"
          onClick={() => setDark((v) => !v)}
          aria-pressed={dark}
          className="h-14 bg-clay px-8 text-[18px] font-bold text-ink transition-transform duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0"
        >
          {dark ? 'Let it look again' : 'Cover its eyes'}
        </button>
      </div>
      <p aria-live="polite" className="mx-auto mt-4 min-h-[1.5em] max-w-[44ch] text-center text-[18px] text-cream/75">
        {dark ? 'It still helps. It just has no idea who you are.' : 'We told it about the debt, the ex and the wallet. With our name on all of it.'}
      </p>
    </div>
  )
}
