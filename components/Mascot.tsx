'use client'

import { useEffect, useRef } from 'react'

const BODY =
  'M184.0 40.9C193.6 32.7 206.4 32.7 216.0 40.9C225.6 49.0 224.8 77.6 234.5 83.7C244.3 89.8 256.6 71.8 267.3 72.9C277.9 74.1 286.1 80.1 290.5 89.9C294.9 99.6 280.6 117.4 290.4 124.3C300.3 131.2 330.6 119.9 342.4 126.3C354.2 132.6 358.5 145.8 352.7 157.9C346.8 170.0 314.5 178.4 311.8 190.0C309.0 201.6 334.8 208.1 338.0 219.0C341.2 230.0 337.7 240.7 328.7 247.6C319.7 254.6 295.4 245.1 290.4 255.7C285.5 266.3 305.3 290.8 302.6 303.5C299.9 316.2 289.2 324.0 276.2 322.7C263.3 321.3 246.3 296.0 234.5 296.3C222.8 296.6 223.7 318.9 214.4 324.2C205.1 329.5 194.9 329.5 185.6 324.2C176.3 318.9 177.6 295.8 165.5 296.3C153.3 296.7 135.0 324.6 121.5 326.6C108.0 328.6 96.6 320.3 94.4 306.8C92.1 293.4 113.7 267.1 109.6 255.7C105.5 244.3 81.4 254.0 72.7 247.0C63.9 240.0 60.5 229.5 63.5 218.7C66.4 207.9 90.2 201.3 88.3 190.0C86.3 178.7 58.0 170.8 53.2 159.1C48.4 147.5 52.4 135.3 63.1 128.7C73.8 122.1 101.9 133.0 109.6 124.3C117.3 115.7 99.9 94.4 103.4 83.2C107.0 71.9 116.5 65.0 128.3 65.1C140.1 65.2 154.9 88.3 165.5 83.7C176.1 79.1 174.4 49.0 184.0 40.9Z'

/**
 * The face of Zlaude. Its eyes follow the pointer, and a black bar drops over
 * them when there is something it should not see. Pushed up, the bar rests on
 * its forehead like a pair of sunglasses.
 */
export function Mascot({
  covered = false,
  mouth = 'smile',
  bar = true,
  coin = true,
  outline = '#0b0b0a',
  className = '',
}: {
  covered?: boolean
  mouth?: 'smile' | 'open'
  bar?: boolean
  coin?: boolean
  /** Colour of arms and legs, so they stay visible on black. */
  outline?: string
  className?: string
}) {
  const eyes = useRef<SVGGElement>(null)
  const root = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const look = (event: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = root.current?.getBoundingClientRect()
        if (!box || !eyes.current) return
        const dx = event.clientX - (box.left + box.width / 2)
        const dy = event.clientY - (box.top + box.height * 0.42)
        const far = Math.hypot(dx, dy) || 1
        const reach = Math.min(1, far / 160)
        eyes.current.style.transform = `translate(${((dx / far) * 10 * reach).toFixed(1)}px, ${((dy / far) * 13 * reach).toFixed(1)}px)`
      })
    }
    window.addEventListener('pointermove', look, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', look)
    }
  }, [])

  return (
    <svg ref={root} viewBox="14 24 388 386" className={`mascot ${className}`} data-covered={covered} aria-hidden="true">
      <g fill="none" stroke={outline} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <path d="M160 290 C158 345 156 365 152 398 L128 400" />
        <path d="M240 290 C242 345 244 365 248 398 L272 400" />
        <path d="M72 232 C44 250 34 275 40 300" className="mascot-arm" />
        {coin && <path d="M328 228 C356 214 366 186 362 156" />}
      </g>
      {outline !== '#0b0b0a' && <path d={BODY} fill="none" stroke={outline} strokeWidth="16" strokeLinejoin="round" />}
      <path d={BODY} fill="var(--color-clay)" stroke="#0b0b0a" strokeWidth="9" strokeLinejoin="round" />
      {coin && (
        <g className="mascot-coin">
          <circle cx="362" cy="122" r="34" fill="var(--color-gold)" stroke="#0b0b0a" strokeWidth="8" />
          <path d="M349 108h26l-26 28h26" fill="none" stroke="#0b0b0a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {mouth === 'open' ? (
        <g>
          <path d="M138 234 Q200 250 262 229 C264 272 232 288 200 287 C168 286 138 272 138 234Z" fill="#0b0b0a" stroke="#0b0b0a" strokeWidth="7" strokeLinejoin="round" />
          <path d="M168 277 Q200 254 234 275 Q202 288 168 277Z" fill="var(--color-gold)" />
        </g>
      ) : (
        <path d="M178 246 Q200 264 224 244" fill="none" stroke="#0b0b0a" strokeWidth="8" strokeLinecap="round" />
      )}
      <g className="mascot-eyes">
        <ellipse cx="162" cy="180" rx="23" ry="28" fill="#fff" stroke="#0b0b0a" strokeWidth="7" />
        <ellipse cx="238" cy="180" rx="23" ry="28" fill="#fff" stroke="#0b0b0a" strokeWidth="7" />
        <g ref={eyes} className="mascot-look">
          <circle cx="162" cy="180" r="11" fill="#0b0b0a" />
          <circle cx="238" cy="180" r="11" fill="#0b0b0a" />
        </g>
      </g>
      {bar && <rect x="92" y="142" width="216" height="76" rx="4" fill="#0b0b0a" className="mascot-bar" />}
    </svg>
  )
}
