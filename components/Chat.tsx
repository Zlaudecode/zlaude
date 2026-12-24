'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { buyUrl, githubUrl } from '@/lib/brand'
import { clearDraft, peekDraft } from '@/lib/draft'
import { MAX_HISTORY_CHARS, MAX_MESSAGE_CHARS, MIN_COINS, MOST_PER_DAY } from '@/lib/limits'
import { collectPasses, fetchPool, savedPasses, savePasses, type Pass, type Pool } from '@/lib/passClient'
import { followEdit, pieces, Vault, type Overrides, type Piece } from '@/lib/redact'
import { findWallets, phantomLink, proveHolder, type Wallet } from '@/lib/wallet'
import { Answer } from './Answer'
import { GitHubLogo, Wordmark } from './Logo'
import { Mascot } from './Mascot'
import { ClaudeView, RedactField, Unsure } from './Redaction'

type Message =
  | { id: number; role: 'user'; shown: Piece[]; sent: string }
  | { id: number; role: 'assistant'; sent: string; done: boolean }

const STARTERS = [
  'My landlord Peter Hansen kept my $1,800 deposit. Write him a firm email.',
  'I owe $23,000 on two cards and earn $3,900 a month. Where do I start?',
  'My girlfriend Emma found my trades. How do I tell her I lost 40 SOL?',
]

/** The newest messages that fit, always starting with one from the user. */
function recent(messages: Message[]): { role: 'user' | 'assistant'; content: string }[] {
  const out: { role: 'user' | 'assistant'; content: string }[] = []
  let total = 0
  for (const m of [...messages].reverse()) {
    total += m.sent.length
    if (out.length > 0 && (total > MAX_HISTORY_CHARS || out.length >= 59)) break
    out.unshift({ role: m.role, content: m.sent })
  }
  while (out[0]?.role === 'assistant') out.shift()
  return out
}

export function Chat() {
  const [text, setText] = useState(() => peekDraft()?.text ?? '')
  const [overrides, setOverrides] = useState<Overrides>(() => peekDraft()?.overrides ?? {})
  const [messages, setMessages] = useState<Message[]>([])
  const [vault, setVault] = useState(() => new Vault())
  const [pool, setPool] = useState<Pool | null>(null)
  const [passes, setPasses] = useState<Pass[]>([])
  const [choices, setChoices] = useState<Wallet[]>([])
  const [unlocking, setUnlocking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const nextId = useRef(1)
  const abort = useRef<AbortController | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    clearDraft()
    let live = true
    fetchPool()
      .then((p) => {
        if (!live) return
        setPool(p)
        setPasses(savedPasses())
      })
      .catch(() => live && setNotice('Could not reach Zlaude. Check your connection and reload.'))
    return () => {
      live = false
      abort.current?.abort()
    }
  }, [])

  const keep = useCallback((next: Pass[]) => {
    setPasses(next)
    savePasses(next)
  }, [])

  const patchLast = (change: (m: Extract<Message, { role: 'assistant' }>) => Message) =>
    setMessages((all) => all.map((m, i) => (i === all.length - 1 && m.role === 'assistant' ? change(m) : m)))

  /** The wallet signs once, and the browser gets today's passes. The chat never hears about the wallet. */
  const unlock = async (wallet: Wallet) => {
    if (!pool?.key || unlocking) return
    setChoices([])
    setNotice('')
    setUnlocking(true)
    try {
      keep(await collectPasses(pool.key, MOST_PER_DAY, await proveHolder(wallet)))
      field.current?.focus()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The wallet did not answer.')
    } finally {
      setUnlocking(false)
    }
  }

  const connect = () => {
    const found = findWallets()
    if (found.length === 1) void unlock(found[0])
    else if (found.length > 1) setChoices(found)
    else if (/android|iphone|ipad/i.test(navigator.userAgent)) window.location.href = phantomLink()
    else setNotice('No Solana wallet found in this browser. Install Phantom or Solflare and reload.')
  }

  const send = async () => {
    const value = text.trim()
    if (!value || busy || !pool?.open || passes.length === 0) return
    setNotice('')
    setBusy(true)

    const [pass, ...rest] = passes
    const mine: Message = { id: nextId.current++, role: 'user', shown: pieces(value, overrides), sent: vault.mask(value, overrides) }
    const history = [...messages, mine]
    setMessages([...history, { id: nextId.current++, role: 'assistant', sent: '', done: false }])
    setText('')
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'end' }))

    const undo = (why: string) => {
      setMessages(messages)
      setText(value)
      setNotice(why)
    }

    const controller = new AbortController()
    abort.current = controller
    let answer = ''
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pass, messages: recent(history) }),
        signal: controller.signal,
      })
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string }
        // A dead pass is thrown away. In every other case it is still good.
        if (body.code === 'pass') keep(rest)
        undo(body.error ?? 'Claude did not answer. Try again.')
        return
      }
      keep(rest)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      for (;;) {
        const { done, value: chunk } = await reader.read()
        if (done) break
        answer += chunk
        const soFar = answer
        patchLast((m) => ({ ...m, sent: soFar }))
      }
    } catch {
      if (!answer && !controller.signal.aborted) undo('The connection dropped. Try again.')
      else if (!answer) {
        // Stopped by hand. Claude was already asked, so the pass is spent.
        keep(rest)
        undo('')
      }
      else if (!controller.signal.aborted) setNotice('The connection dropped before the answer was done.')
    } finally {
      patchLast((m) => ({ ...m, done: true }))
      abort.current = null
      setBusy(false)
      fetchPool().then(setPool).catch(() => {})
    }
  }

  const startOver = () => {
    abort.current?.abort()
    setMessages([])
    setVault(new Vault())
    setOverrides({})
    setText('')
    setNotice('')
    field.current?.focus()
  }

  const hasBlack = pieces(text, overrides).some((p) => p.kind)
  const lastSent = messages.findLast((m) => m.role === 'user')
  const lastHidden = lastSent?.role === 'user' && lastSent.shown.some((p) => p.kind !== null)
  const left = passes.length
  const locked = Boolean(pool?.open) && left === 0
  const need = `${MIN_COINS.toLocaleString('en-US')} $ZLAUDE`
  const status = !pool
    ? ''
    : !pool.open
      ? `The chat opens with the coin. You need ${need} to use it. The black bars work now.`
      : pool.left === 0
        ? "Today's pool is empty. It fills up again at midnight UTC."
        : locked
          ? `Hold ${need} (0.2%) to chat. You sign once, nothing moves, and the chat never sees your wallet.`
          : `${left} ${left === 1 ? 'message' : 'messages'} left today`

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <header className="shrink-0 bg-gold">
        <div className="mx-auto flex h-16 max-w-[820px] items-center gap-3 px-5">
          <Link href="/" aria-label="Zlaude, front page" className="mr-auto rounded-sm py-2">
            <Wordmark className="text-[24px]" />
          </Link>
          <Link href="/how-it-works" className="px-2 py-3 text-[15px] font-medium underline-offset-4 hover:underline">
            How it works
          </Link>
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noreferrer noopener" aria-label="Zlaude on GitHub" className="inline-flex size-11 items-center justify-center">
              <GitHubLogo />
            </a>
          )}
          {messages.length > 0 && (
            <button type="button" onClick={startOver} className="h-10 bg-ink px-4 text-[15px] font-medium text-paper">
              Wipe chat
            </button>
          )}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-[820px] flex-col px-5 py-8">
          {messages.length === 0 ? (
            <div className="my-auto pb-24 sm:pb-10">
              <h1 className="big max-w-[11ch] text-[clamp(40px,8vw,84px)]">say it. it can&apos;t see who you are.</h1>
              <ul className="mt-8 border-t-[3px] border-ink">
                {STARTERS.map((starter) => (
                  <li key={starter} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => {
                        setText(starter)
                        field.current?.focus()
                      }}
                      className="w-full py-3.5 text-left text-[17px] leading-snug underline-offset-4 hover:underline"
                    >
                      {starter}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ol className="flex flex-col gap-8 pb-20" aria-live="polite">
              {messages.map((m) => (
                <li key={m.id}>
                  {m.role === 'user' ? (
                    <SentMessage shown={m.shown} />
                  ) : m.sent ? (
                    <>
                      <Answer text={m.sent} streaming={!m.done} vault={vault} />
                      {m.done && <CopyButton text={vault.restore(m.sent)} />}
                    </>
                  ) : (
                    !m.done && <span role="status" aria-label="Claude is thinking" className="waiting inline-block h-[1.1em] w-16 rounded-[2px] bg-ink" />
                  )}
                </li>
              ))}
            </ol>
          )}
          <div ref={end} className="h-px scroll-mb-8" />
        </div>
      </main>

      <div className="relative shrink-0 border-t-[3px] border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
        {/* Sits on the edge of the box and covers its eyes when you write something private. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-full mx-auto max-w-[820px] px-5">
          <Mascot covered={hasBlack || (busy && lastHidden)} className={`ml-auto mr-1 -mb-[5px] ${messages.length ? 'w-[72px]' : 'w-[92px] sm:w-[190px] [@media(max-height:640px)]:w-[60px]'} transition-[width] duration-300 ease-out`} />
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void send()
          }}
          className="mx-auto max-w-[820px] px-5 pb-3 pt-4"
        >
          {notice && (
            <p role="alert" className="mb-3 bg-gold px-3 py-2 text-[15px] font-medium">
              {notice}
            </p>
          )}
          {choices.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {choices.map((wallet) => (
                <button key={wallet.name} type="button" onClick={() => void unlock(wallet)} className="h-11 border-[3px] border-ink px-4 text-[15px] font-bold hover:bg-gold">
                  {wallet.name}
                </button>
              ))}
            </div>
          )}
          {text.trim() && (
            <div className="mb-3 bg-soft px-3 py-2.5">
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-[13px]">
                <p className="text-dim">{hasBlack ? 'Claude gets this' : 'Nothing is hidden yet'}</p>
                <p>
                  Want to make something private? <strong className="whitespace-nowrap bg-gold px-1 font-bold">Highlight it.</strong>
                </p>
              </div>
              <ClaudeView
                text={text}
                overrides={overrides}
                onOverrides={setOverrides}
                className="max-h-[108px] overflow-y-auto text-[15px] leading-[1.6]"
              />
              <Unsure text={text} overrides={overrides} onOverrides={setOverrides} className="mt-2.5" />
            </div>
          )}
          <div className="flex items-end gap-3">
            <div className="max-h-[180px] min-w-0 flex-1 overflow-y-auto py-2">
              <RedactField
                fieldRef={field}
                value={text}
                onChange={(next) => {
                  setOverrides(followEdit(text, next, overrides))
                  setText(next)
                }}
                onOverrides={setOverrides}
                onSubmit={() => void send()}
                overrides={overrides}
                label="Your message"
                placeholder="Write to Claude"
                maxLength={MAX_MESSAGE_CHARS}
                className="text-[18px] leading-[1.5]"
              />
            </div>
            {busy ? (
              <button type="button" onClick={() => abort.current?.abort()} className="h-11 shrink-0 bg-ink px-5 text-[15px] font-semibold text-paper">
                Stop
              </button>
            ) : locked ? (
              <button
                type="button"
                onClick={connect}
                disabled={unlocking || pool?.left === 0}
                className="h-11 shrink-0 bg-clay px-4 text-[15px] font-bold disabled:bg-line disabled:text-dim sm:px-5"
              >
                {unlocking ? 'Checking' : 'Connect wallet'}
              </button>
            ) : (
              <button
                type="submit"
                disabled={!text.trim() || !pool?.open || pool.left === 0}
                className="h-11 shrink-0 bg-ink px-5 text-[15px] font-semibold text-paper disabled:bg-line disabled:text-dim"
              >
                Send
              </button>
            )}
          </div>
          <p className="mt-2 min-h-[20px] text-[13px] text-dim">
            {status}
            {locked && buyUrl && (
              <>
                {' '}
                <a href={buyUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-ink underline underline-offset-4">
                  Get $ZLAUDE
                </a>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          },
          () => {},
        )
      }
      className="mt-2 py-1 text-[13px] text-dim underline underline-offset-4"
    >
      {copied ? 'Copied, with the real words in it' : 'Copy answer'}
    </button>
  )
}

/** Your own message after sending: solid black, the way Claude got it. Tap to peek. */
function SentMessage({ shown }: { shown: Piece[] }) {
  const [peek, setPeek] = useState(false)
  const hidden = shown.some((p) => p.kind)
  return (
    <div className="ml-auto w-fit max-w-[88%] border-[3px] border-ink bg-cream px-4 py-3">
      <p className="whitespace-pre-wrap break-words">
        {shown.map((p) =>
          p.kind ? (
            <span key={p.start} className="bar" data-peek={peek} aria-label={peek ? undefined : 'hidden'}>
              {p.text}
            </span>
          ) : (
            <span key={p.start}>{p.text}</span>
          ),
        )}
      </p>
      {hidden && (
        <button type="button" onClick={() => setPeek((v) => !v)} className="mt-1.5 py-1 text-[13px] text-dim underline underline-offset-4">
          {peek ? 'Hide again' : 'Show me'}
        </button>
      )}
    </div>
  )
}
