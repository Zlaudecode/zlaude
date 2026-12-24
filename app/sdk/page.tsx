import type { Metadata } from 'next'
import { CodeTabs, type Sample } from '@/components/CodeTabs'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Mascot } from '@/components/Mascot'
import { githubUrl } from '@/lib/brand'

export const metadata: Metadata = {
  title: 'SDK',
  description: 'Use Claude Code and Codex like you always do. Names, keys and wallets are hidden on your own computer, before anything is sent.',
}

const START: Sample[] = [
  {
    name: 'Claude Code',
    code: `npm install -g https://zlaude.fun/zlaude.tgz

zlaude claude`,
  },
  {
    name: 'Codex',
    code: `npm install -g https://zlaude.fun/zlaude.tgz

zlaude codex`,
  },
  {
    name: 'Your own app',
    code: `// npm install https://zlaude.fun/zlaude.tgz
import Anthropic from '@anthropic-ai/sdk'
import { zlaude } from 'zlaude'

// Hidden on the machine this runs on. One for each conversation.
const claude = new Anthropic({ fetch: zlaude().fetch })`,
  },
]

const bar = 'rounded-[2px] bg-ink px-[0.3em] text-cream'
const mark = 'rounded-[2px] bg-gold px-[0.3em]'

/** The same three files, on both sides. */
const FILES: { file: string; before: string; real: string; label: string; after: string }[] = [
  { file: '.env', before: 'STRIPE_KEY=', real: 'sk_live_51Hq8Zk', label: 'ZLAUDE_SECRET_1', after: '' },
  { file: 'invoice.test.ts', before: "name: '", real: 'Sarah Jones', label: 'ZLAUDE_NAME_1', after: "'" },
  { file: 'pay.ts', before: '// treasury ', real: '7xKXtg2C...gAsU', label: 'ZLAUDE_WALLET_1', after: '' },
]

const EXTRAS = [
  {
    title: 'See it before you trust it',
    body: 'Check a file without sending anything. Or save a copy of exactly what was sent, and read it afterwards.',
    code: `zlaude check .env
zlaude --save sent.log claude`,
  },
  {
    title: 'Your own words too',
    body: 'A project name or a client only you know is private? Put it on the list. A repo you downloaded can add to the list, but it cannot turn the hiding off.',
    code: `zlaude --hide "project falcon" claude

// or in ~/.zlaude.json
{ "hide": ["project falcon"] }`,
  },
  {
    title: 'If it cannot read it, it does not send it',
    body: 'Every request is opened and checked on your computer. One that cannot be read is stopped there, and you get an error instead of a leak.',
    code: `zlaude: not sent, because it
could not be read`,
  },
]

const HONEST: [string, string][] = [
  ['It can miss something.', 'An unusual name, a nickname or a strange kind of key can slip through. So can half a secret, if a command only prints a part of it. Use --hide for what you know is private, and --save to check.'],
  ['Anthropic or OpenAI still know your account.', 'You use your own login. They also read everything that is not hidden, like the code itself.'],
  ['Commands run with the real values.', 'If the agent runs curl with your key, the key is sent to that address, just like without Zlaude. The same goes for MCP servers. Keep reading what you approve.'],
  ['Images and PDFs are sent as they are.', 'It cannot read those. It tells you when it happens.'],
  ['Only what you start with zlaude.', 'Not the desktop apps and not the editor extensions. Codex also contacts OpenAI and GitHub on its own when it starts, and that does not go through here.'],
  ['Some things are off.', 'In Claude Code, /feedback, remote control and auto-update go around Zlaude, so they are turned off. Bedrock, Vertex and Foundry do not work. On Windows you need WSL.'],
]

const heading = 'big text-[clamp(34px,4.6vw,62px)]'

function Side({ title, note, hidden }: { title: string; note: string; hidden: boolean }) {
  return (
    <div className="border-[3px] border-ink bg-paper">
      <h3 className="border-b-[3px] border-ink px-5 py-3 text-[18px] font-bold">{title}</h3>
      <dl className="space-y-4 px-5 py-5 font-mono text-[14px] leading-[1.6] sm:text-[15px]">
        {FILES.map((f) => (
          <div key={f.file}>
            <dt className="text-dim">{f.file}</dt>
            <dd className="[overflow-wrap:anywhere]">
              {f.before}
              <span className={hidden ? bar : mark}>{hidden ? f.label : f.real}</span>
              {f.after}
            </dd>
          </div>
        ))}
      </dl>
      <p className="px-5 pb-5 text-[16px]">{note}</p>
    </div>
  )
}

export default function SdkPage() {
  return (
    <>
      <div className="overflow-hidden bg-gold">
        <Header />
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] items-end gap-x-8 px-5 pt-6 sm:px-8 sm:pt-10 md:grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)]">
          <div className="pb-8 md:pb-16">
            <h1 className="big text-[clamp(38px,6.4vw,84px)]">
              <span className="block">same terminal.</span> <span className="block">the names stay home.</span>
            </h1>
            <p className="mt-6 max-w-[48ch] text-[18px] leading-[1.4] sm:text-[21px]">
              Use Claude Code and Codex like you always do. Names, keys and wallets are hidden on your own computer, before anything is sent.
            </p>
          </div>
          <Mascot covered className="-mb-[2px] ml-auto w-[44%] md:w-full" />
        </div>
      </div>

      <main>
        <section className="bg-[#fdab55]">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
            <div>
              <h2 className={heading}>one word in front.</h2>
              <p className="mt-6 max-w-[40ch] text-[18px]">
                You use your own login. No Zlaude account, no wallet, no coin. It goes straight from your computer to Anthropic or OpenAI, and never through us.
              </p>
              <p className="mt-4 text-[15px]">Needs Node 22 or newer. Mac, Linux or WSL.</p>
            </div>
            <CodeTabs samples={START} label="What you use" />
          </div>
        </section>

        <section className="bg-cream">
          <div className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
            <h2 className={heading}>it reads your whole repo</h2>
            <p className="mt-6 max-w-[58ch] text-[18px]">
              The .env, the customer in a test, the wallet in a comment. The model only needs to know that something is there, not what it is.
            </p>
            <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
              <Side title="On your computer" note="When the model writes a label in a file or a command, the real value is put back first. So your code still works." hidden={false} />
              <Side title="What the model gets" note="The same value gets the same label every time, so it can still follow what belongs together." hidden />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <h2 className={`${heading} mb-10`}>you can check it</h2>
          <ul>
            {EXTRAS.map((extra) => (
              <li key={extra.title} className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-5 border-t-[3px] border-ink py-8 md:grid-cols-2">
                <div>
                  <h3 className="text-[clamp(24px,2.6vw,34px)] font-bold leading-[1.06] tracking-[-0.03em]">{extra.title}</h3>
                  <p className="mt-3 max-w-[48ch] text-[18px]">{extra.body}</p>
                </div>
                <pre tabIndex={0} aria-label={`Example: ${extra.title}`} className="overflow-x-auto border-[3px] border-ink bg-cream px-5 py-4 font-mono text-[14px] leading-[1.6]">{extra.code}</pre>
              </li>
            ))}
          </ul>
          <p className="border-t-[3px] border-ink pt-6 text-[18px]">
            <a href={`${githubUrl}/tree/main/sdk`} target="_blank" rel="noreferrer noopener" className="font-bold underline underline-offset-4">Read the code</a>. You can build the same file yourself and compare.
          </p>
        </section>

        <section id="limits" className="scroll-mt-4 bg-gold">
          <div className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
            <h2 className={`${heading} mb-10`}>what it cannot do</h2>
            <dl>
              {HONEST.map(([title, body]) => (
                <div key={title} className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-2 border-t-[3px] border-ink py-6 md:grid-cols-2">
                  <dt className="text-[24px] font-bold leading-snug tracking-[-0.025em]">{title}</dt>
                  <dd className="max-w-[58ch]">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
