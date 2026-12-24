'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { hiddenAround, hideRange, wholeWords, type Overrides } from '@/lib/redact'
import { toggled } from './Redaction'

export type Picked = { start: number; end: number }

/** The place on screen of a stretch of letters inside a box. */
function placeOf(box: HTMLElement, { start, end }: Picked): DOMRect | null {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let at = 0
  let open = false
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0
    if (!open && start < at + length) {
      range.setStart(node, start - at)
      open = true
    }
    if (open && end <= at + length) {
      range.setEnd(node, end - at)
      return range.getBoundingClientRect()
    }
    at += length
  }
  return null
}

/** Floats over the highlighted text and blacks it out. On something black it does the opposite. */
export function PrivateButton({
  text,
  overrides,
  picked,
  box,
  onOverrides,
  onDone,
}: {
  text: string
  overrides: Overrides
  picked: Picked
  box: RefObject<HTMLElement | null>
  onOverrides: (next: Overrides) => void
  onDone: () => void
}) {
  const button = useRef<HTMLButtonElement>(null)
  const { start, end } = wholeWords(text, picked.start, picked.end)
  const black = hiddenAround(text, picked.start, picked.end, overrides)

  useLayoutEffect(() => {
    const place = () => {
      const el = button.current
      const rect = box.current && placeOf(box.current, { start, end })
      if (!el || !rect) return
      // Phones put their own copy menu right above the highlight, so stay clear of it.
      const lift = window.matchMedia('(pointer: coarse)').matches ? 104 : 52
      const half = el.offsetWidth / 2 + 8
      const x = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half)
      const y = rect.top - lift >= 8 ? rect.top - lift : rect.bottom + 10
      el.style.left = `${x}px`
      el.style.top = `${Math.max(8, Math.min(y, window.innerHeight - 52))}px`
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [box, start, end, text])

  if (start === end) return null
  return createPortal(
    <button
      ref={button}
      type="button"
      // Keeps the highlight and the keyboard where they are.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        onOverrides(black ? toggled(overrides, black.rule ?? black.text, false) : hideRange(text, start, end, overrides))
        onDone()
      }}
      className="private-button fixed z-50 h-11 -translate-x-1/2 whitespace-nowrap border-[3px] border-ink bg-gold px-4 text-[15px] font-bold text-ink"
    >
      {black ? 'Show Claude' : 'Make private'}
    </button>,
    document.body,
  )
}
