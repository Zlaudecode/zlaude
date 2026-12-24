'use client'

import { useRef, useState, type ReactNode } from 'react'
import { buyUrl } from '@/lib/brand'
import { API_KEY_DAYS, apiKeyMessage, MIN_COINS } from '@/lib/limits'
import { followEdit, holdPartial, LABEL, pieces, Vault, type Overrides } from '@/lib/redact'
import { findWallets, phantomLink, proveHolder, type Wallet } from '@/lib/wallet'
import { CopyText } from './CopyText'
import { Unsure } from './Redaction'

const EXAMPLE = "I'm a nurse in Lisbon and Sarah Jones owes me $4,200. Write her a short text."

type Result = { sent: string; rules: Overrides; answer: string; left: number; done: boolean }

/** Splits an answer so the values that were put back can be shown in gold. */
function withGold(text: string, vault: Vault): ReactNode[] {
  const out: ReactNode[] = []
  let at = 0
  for (const match of text.matchAll(LABEL)) {
    const value = vault.value(match[0])
    if (value === undefined) continue
    out.push(text.slice(at, match.index), <mark key={match.index} className="rounded-[2px] bg-gold px-[0.12em] text-ink">{value}</mark>)
    at = match.index + match[0].length
  }
  out.push(text.slice(at))
  return out
}

/** Get a key, then try it on the spot. The key lives in this tab only. */
export function ApiDesk() {
  const [apiKey, setApiKey] = useState('')
  const [perDay, setPerDay] = useState(0)
  const [choices, setChoices] = useState<Wallet[]>([])
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState('')
  const [text, setText] = useState(EXAMPLE)
  const [overrides, setOverrides] = useState<Overrides>({})
  const [result, setResult] = useState<Result | null>(null)
  const [asking, setAsking] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)

  const make = async (wallet: Wallet) => {
    setChoices([])
    setNotice('')
    setWorking(true)
    try {
      const proof = await proveHolder(wallet, apiKeyMessage)
      const res = await fetch('/api/key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(proof) })
      const body = (await res.json()) as { key?: string; per_day?: number; error?: { message: string } }
      if (!res.ok || !body.key) throw new Error(body.error?.message ?? 'Could not make a key. Try again.')
      setApiKey(body.key)
      setPerDay(body.per_day ?? 0)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The wallet did not answer.')
    } finally {
      setWorking(false)
    }
  }

  const connect = () => {
    const found = findWallets()
    if (found.length === 1) void make(found[0])
    else if (found.length > 1) setChoices(found)
    else if (/android|iphone|ipad/i.test(navigator.userAgent)) window.location.href = phantomLink()
    else setNotice('No Solana wallet found in this browser. Install Phantom or Solflare and reload.')
  }

  const vault = new Vault()
  const parts = pieces(text, overrides)
  const preview = vault.mask(text, overrides)

  const ask = async () => {
    if (!apiKey || asking || !text.trim()) return
    setAsking(true)
    setNotice('')
    setResult(null)
    let answer = ''
    try {
      // Hidden here first, so this page never sends the real words either. "strict" makes the server check that.
      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
        body: JSON.stringify({ stream: true, max_tokens: 400, messages: [{ role: 'user', content: preview }], zlaude: { privacy: 'strict' } }),
      })
      if (!res.ok || !res.body) throw new Error(((await res.json()) as { error?: { message?: string } }).error?.message)
      const left = Number(res.headers.get('zlaude-left') ?? 0)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      for (;;) {
        const { done, value } = await reader.read()
        buffer += value ?? ''
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const event = JSON.parse(line.slice(5)) as { type: string; delta?: { text?: string }; error?: { message: string } }
          if (event.type === 'error') throw new Error(event.error?.message)
          answer += event.delta?.text ?? ''
        }
        setResult({ sent: text, rules: overrides, answer, left, done })
        if (done) break
      }
    } catch (error) {
      setNotice((error instanceof Error && error.message) || 'The connection dropped. Try again.')
    } finally {
      setAsking(false)
    }
  }

  // The answer belongs to the text it was made from, not to what is in the box now.
  const answerVault = new Vault()
  if (result) answerVault.mask(result.sent, result.rules)

  return (
    <div className="border-[3px] border-ink bg-paper">
      <div className="border-b-[3px] border-ink px-5 py-6 sm:px-7">
        {apiKey ? (
          <>
            <p className="text-[15px]">
              <strong>Your key.</strong> Copy it now, it is only shown this once. {perDay} calls a day for {API_KEY_DAYS} days.
            </p>
            <div className="mt-3 flex border-[3px] border-ink">
              <code className="min-w-0 flex-1 select-all overflow-x-auto whitespace-nowrap bg-cream px-4 py-3 font-mono text-[14px]">{apiKey}</code>
              <CopyText text={apiKey} className="w-[88px] shrink-0 bg-ink text-[15px] font-bold text-paper" />
            </div>
            <p className="mt-3 text-[14px] text-dim">Keep it on your server, never in a web page. Lost it, or did it leak? Make a new one and this one dies.</p>
          </>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-[17px] leading-snug">
              <strong>Hold {MIN_COINS.toLocaleString('en-US')} $ZLAUDE and get a key.</strong> No email. You sign once and nothing moves.
            </p>
            <div className="flex flex-wrap gap-2">
              {choices.length > 0 ? (
                choices.map((wallet) => (
                  <button key={wallet.name} type="button" onClick={() => void make(wallet)} className="h-12 border-[3px] border-ink px-4 text-[15px] font-bold hover:bg-gold">
                    {wallet.name}
                  </button>
                ))
              ) : (
                <button type="button" onClick={connect} disabled={working} className="h-12 bg-clay px-6 text-[16px] font-bold disabled:bg-line disabled:text-dim">
                  {working ? 'Checking' : 'Get a key'}
                </button>
              )}
              {buyUrl && (
                <a href={buyUrl} target="_blank" rel="noreferrer noopener" className="inline-flex h-12 items-center border-[3px] border-ink px-5 text-[15px] font-bold hover:bg-cream">
                  Get $ZLAUDE
                </a>
              )}
            </div>
          </div>
        )}
        {notice && <p role="alert" className="mt-4 bg-gold px-3 py-2 text-[15px] font-medium">{notice}</p>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2">
        <div className="flex flex-col border-b-[3px] border-ink p-5 sm:p-7 md:border-b-0 md:border-r-[3px]">
          <label htmlFor="api-try" className="text-[14px] font-bold">Your app sends</label>
          <textarea
            id="api-try"
            ref={field}
            value={text}
            onChange={(event) => {
              setOverrides(followEdit(text, event.target.value, overrides))
              setText(event.target.value)
            }}
            maxLength={1000}
            rows={4}
            className="mt-2 min-h-[132px] w-full flex-1 resize-none text-[18px] leading-[1.5] outline-none sm:text-[20px]"
          />
          <Unsure text={text} overrides={overrides} onOverrides={setOverrides} className="mt-4" />
        </div>
        <div className="bg-ink p-5 text-cream sm:p-7">
          <p className="text-[14px] font-bold text-gold">Claude gets</p>
          <p className="mt-2 min-h-[132px] whitespace-pre-wrap break-words text-[18px] leading-[1.5] sm:text-[20px]">
            {parts.map((p) => (p.kind ? <span key={p.start} className="text-gold">{vault.label(p.text, p.kind)}</span> : <span key={p.start}>{p.text}</span>))}
          </p>
        </div>
      </div>

      <div className="border-t-[3px] border-ink p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="mr-auto text-[14px] font-bold">Your app gets back</p>
          {result?.done && <p className="text-[14px] text-dim">{result.left} calls left today</p>}
          <button type="button" onClick={() => void ask()} disabled={!apiKey || asking || !text.trim()} className="h-11 bg-ink px-5 text-[15px] font-semibold text-paper disabled:bg-line disabled:text-dim">
            {asking ? 'Asking' : apiKey ? 'Send it' : 'Needs a key'}
          </button>
        </div>
        <div aria-live="polite" className="mt-3 whitespace-pre-wrap break-words text-[17px] leading-[1.55]">
          {result?.answer ? (
            withGold(result.done ? result.answer : holdPartial(result.answer), answerVault)
          ) : (
            <span className="text-dim">
              {asking ? 'Claude is writing.' : result?.done ? 'Claude chose not to answer this one.' : <>The answer, with the real words back in <mark className="rounded-[2px] bg-gold px-[0.12em] text-ink">gold</mark>. One try costs one call.</>}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
