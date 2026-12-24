'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { doubts, overrideKey, pieces, type Overrides } from '@/lib/redact'
import { PrivateButton, type Picked } from './PrivateButton'

const KIND_NAMES: Record<string, string> = {
  NAME: 'a name', AMOUNT: 'an amount', WALLET: 'a wallet', SECRET: 'a key', EMAIL: 'an email', PHONE: 'a phone number', LINK: 'a link',
  HANDLE: 'a handle', ADDRESS: 'an address', DATE: 'a date', ID: 'a number', PLACE: 'a place', COMPANY: 'a workplace', HIDDEN: 'something you hid',
}

/** Follows what is highlighted, with mouse, finger or keyboard. Waits until the mouse is let go. */
function useHighlight(read: () => Picked | null): [Picked | null, () => void] {
  const [picked, setPicked] = useState<Picked | null>(null)
  const latest = useRef(read)
  useEffect(() => {
    latest.current = read
  })
  useEffect(() => {
    let holding = false
    // A phone can drop the highlight when you press the button, before the press counts.
    let pressing = false
    const look = () => {
      if (holding || pressing) return
      const next = latest.current()
      setPicked((was) => (was?.start === next?.start && was?.end === next?.end ? was : next))
    }
    const down = (event: PointerEvent) => {
      pressing = event.target instanceof Element && event.target.closest('.private-button') !== null
      holding = event.pointerType === 'mouse'
    }
    const up = () => {
      holding = false
      // The browser settles the highlight right after this event.
      setTimeout(look)
    }
    // Text boxes report on themselves in some browsers and on the page in others.
    document.addEventListener('selectionchange', look, true)
    document.addEventListener('select', look, true)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    return () => {
      document.removeEventListener('selectionchange', look, true)
      document.removeEventListener('select', look, true)
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
    }
  }, [])
  const clear = useCallback(() => setPicked(null), [])
  return [picked, clear]
}

/**
 * The box you type in. A real textarea sits on top of a copy of the text, and
 * the copy draws the black. You can still read your own words here.
 */
export function RedactField({
  value,
  onChange,
  overrides,
  onOverrides,
  placeholder,
  label,
  onSubmit,
  onFocus,
  className = '',
  maxLength,
  fieldRef,
}: {
  value: string
  onChange: (value: string) => void
  overrides: Overrides
  onOverrides: (next: Overrides) => void
  placeholder?: string
  label: string
  onSubmit?: () => void
  onFocus?: () => void
  className?: string
  maxLength?: number
  fieldRef?: Ref<HTMLTextAreaElement>
}) {
  const copy = useRef<HTMLDivElement>(null)
  const [picked, clear] = useHighlight(() => {
    const area = copy.current?.nextElementSibling
    if (!(area instanceof HTMLTextAreaElement) || document.activeElement !== area) return null
    const { selectionStart: start, selectionEnd: end } = area
    return start === end ? null : { start, end }
  })
  const onKeyDown = (event: KeyboardEvent) => {
    if (!onSubmit || event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    onSubmit()
  }
  return (
    <div className={`field ${className}`}>
      <div ref={copy} aria-hidden="true">
        {pieces(value, overrides).map((piece) =>
          piece.kind ? (
            <span key={piece.start} className="typed-bar">{piece.text}</span>
          ) : (
            <span key={piece.start}>{piece.text}</span>
          ),
        )}
        {/* Keeps the copy one line tall when empty, and tall enough after a line break. */}
        {'\u200b'}
      </div>
      <textarea
        ref={fieldRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={clear}
        placeholder={placeholder}
        aria-label={label}
        maxLength={maxLength}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        data-gramm="false"
      />
      {picked && <PrivateButton text={value} overrides={overrides} picked={picked} box={copy} onOverrides={onOverrides} onDone={clear} />}
    </div>
  )
}

/** A tappable word. Not a <button>, because a button cannot break across two lines. */
function Tap({
  onTap,
  byKeys,
  label,
  title,
  className,
  children,
}: {
  onTap: () => void
  byKeys: boolean
  label?: string
  title: string
  className: string
  children: string
}) {
  return (
    <span
      role="button"
      tabIndex={byKeys ? 0 : undefined}
      onClick={() => {
        // Dragging across words is a highlight, not a tap.
        if (window.getSelection()?.isCollapsed !== false) onTap()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onTap()
      }}
      aria-label={label}
      title={title}
      className={`cursor-pointer ${className}`}
    >
      {children}
    </span>
  )
}

/** Where the highlight starts and ends inside a box, counted in letters. */
function pickedIn(box: HTMLElement): Picked | null {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  if (!box.contains(range.startContainer) || !box.contains(range.endContainer)) return null
  const lead = document.createRange()
  lead.selectNodeContents(box)
  lead.setEnd(range.startContainer, range.startOffset)
  const start = lead.toString().length
  const end = start + range.toString().length
  return end > start ? { start, end } : null
}

/** What Claude gets. Tap a word to black it out, tap a bar to let Claude see it, or highlight a passage. */
export function ClaudeView({
  text,
  overrides,
  onOverrides,
  className = '',
}: {
  text: string
  overrides: Overrides
  onOverrides: (next: Overrides) => void
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Follow the typing when the box scrolls.
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [text])

  const [picked, clear] = useHighlight(() => box.current && pickedIn(box.current))
  // Chrome will not highlight across words that can take focus, so they only can when you use the keyboard.
  const [byKeys, setByKeys] = useState(true)
  useEffect(() => {
    const down = () => setByKeys(false)
    const key = (event: globalThis.KeyboardEvent) => event.key === 'Tab' && setByKeys(true)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('keydown', key, true)
    }
  }, [])

  return (
    <>
    <div ref={box} className={`whitespace-pre-wrap break-words ${className}`}>
      {pieces(text, overrides).map((piece) =>
        piece.kind ? (
          <Tap
            key={`${piece.start}-bar`}
            byKeys={byKeys}
            onTap={() => onOverrides(toggled(overrides, piece.rule ?? piece.text, false))}
            label={`Hidden: ${KIND_NAMES[piece.kind]}. Tap to let Claude see it.`}
            title="Tap to let Claude see this"
            className="bar bar-strike"
          >
            {piece.text}
          </Tap>
        ) : (
          piece.text.split(/([\p{L}\d][\p{L}\d'’_-]*)/u).map((part, i) =>
            i % 2 === 1 ? (
              <Tap
                key={`${piece.start}-${i}`}
                byKeys={byKeys}
                onTap={() => onOverrides(toggled(overrides, part, true))}
                title="Tap to black this out"
                className="rounded-[2px] hover:bg-ink/15"
              >
                {part}
              </Tap>
            ) : (
              part
            ),
          )
        ),
      )}
    </div>
    {picked && (
      <PrivateButton
        text={text}
        overrides={overrides}
        picked={picked}
        box={box}
        onOverrides={onOverrides}
        onDone={() => {
          window.getSelection()?.removeAllRanges()
          clear()
        }}
      />
    )}
    </>
  )
}

/** What it was not sure about. One tap hides it. */
export function Unsure({
  text,
  overrides,
  onOverrides,
  className = '',
}: {
  text: string
  overrides: Overrides
  onOverrides: (next: Overrides) => void
  className?: string
}) {
  const found = doubts(text, overrides)
  if (found.length === 0) return null
  const chip = 'relative h-8 px-2.5 text-[14px] font-medium after:absolute after:-inset-y-1.5 after:inset-x-0'
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-2.5 ${className}`}>
      <p className="text-[14px]">Could still point to you:</p>
      {found.map((doubt) => (
        <button
          key={doubt.start}
          type="button"
          onClick={() => onOverrides(toggled(overrides, doubt.text, true))}
          aria-label={`Hide ${doubt.text}`}
          className={`${chip} max-w-[180px] truncate border-2 border-ink bg-paper hover:bg-gold`}
        >
          {doubt.text}
        </button>
      ))}
      {found.length > 1 && (
        <button
          type="button"
          onClick={() => onOverrides(found.reduce((rules, doubt) => toggled(rules, doubt.text, true), overrides))}
          className={`${chip} bg-ink text-paper`}
        >
          Hide all
        </button>
      )}
    </div>
  )
}

/** Applies a tap. Tapping something back to how it was found removes the rule. */
export function toggled(overrides: Overrides, word: string, hide: boolean): Overrides {
  const key = overrideKey(word)
  const next = { ...overrides }
  if (key in next) delete next[key]
  else next[key] = hide
  return next
}
