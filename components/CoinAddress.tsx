'use client'

import { useState } from 'react'
import { brand, buyUrl } from '@/lib/brand'

/** The real address, a copy button and where to buy. Draws nothing until the coin is out. */
export function CoinAddress({ className = '' }: { className?: string }) {
  const [copied, setCopied] = useState(false)
  if (!brand.coinMint) return null

  const copy = () =>
    navigator.clipboard.writeText(brand.coinMint).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      },
      () => {},
    )

  return (
    <div className={`flex flex-col border-[3px] border-ink bg-paper text-left sm:flex-row ${className}`}>
      <p className="min-w-0 flex-1 px-4 py-3">
        <span className="block text-[13px] text-dim">The only real $ZLAUDE address</span>
        <span className="block break-all text-[15px] font-semibold leading-snug">{brand.coinMint}</span>
      </p>
      <div className="flex shrink-0 border-t-[3px] border-ink sm:border-l-[3px] sm:border-t-0">
        <button type="button" onClick={copy} className="min-h-12 w-[92px] flex-1 px-4 text-[15px] font-bold hover:bg-cream">
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
        <a href={buyUrl} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-12 flex-1 items-center justify-center bg-ink px-6 text-[15px] font-bold text-paper">
          Buy
        </a>
      </div>
    </div>
  )
}
