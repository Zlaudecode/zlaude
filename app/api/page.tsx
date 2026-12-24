import type { Metadata } from 'next'
import { ApiDesk } from '@/components/ApiDesk'
import { CodeTabs, type Sample } from '@/components/CodeTabs'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Mascot } from '@/components/Mascot'
import { API_KEY_DAYS, API_PER_MINUTE, HOLDER_TIERS } from '@/lib/limits'

export const metadata: Metadata = {
  title: 'API',
  description: 'Claude for your app, without your users’ names. Works with the packages you already use. Change one line.',
}

const START: Sample[] = [
  {
    name: 'JavaScript',
    code: `import Anthropic from '@anthropic-ai/sdk'

const claude = new Anthropic({
  apiKey: process.env.ZLAUDE_KEY,
  baseURL: 'https://zlaude.fun/api', // the only line that changes
})

const content = 'Text Sarah Jones. She owes me $4,200.'

const answer = await claude.messages.create({
  model: 'claude',
  max_tokens: 500,
  messages: [{ role: 'user', content }],
})

console.log(answer.content[0].text) // Hi Sarah, about the $4,200 ...`,
  },
  {
    name: 'Python',
    code: `import os
from anthropic import Anthropic

claude = Anthropic(
    api_key=os.environ["ZLAUDE_KEY"],
    base_url="https://zlaude.fun/api",  # the only line that changes
)

content = "Text Sarah Jones. She owes me $4,200."

answer = claude.messages.create(
    model="claude",
    max_tokens=500,
    messages=[{"role": "user", "content": content}],
)

print(answer.content[0].text)  # Hi Sarah, about the $4,200 ...`,
  },
  {
    name: 'OpenAI format',
    code: `import OpenAI from 'openai'

// For apps that already speak OpenAI. The answer still comes from Claude.
const ai = new OpenAI({
  apiKey: process.env.ZLAUDE_KEY,
  baseURL: 'https://zlaude.fun/api/v1',
})

const content = 'Text Sarah Jones. She owes me $4,200.'

const answer = await ai.chat.completions.create({
  model: 'claude',
  messages: [{ role: 'user', content }],
})

console.log(answer.choices[0].message.content)`,
  },
  {
    name: 'curl',
    code: `curl https://zlaude.fun/api/v1/messages \\
  -H "x-api-key: $ZLAUDE_KEY" \\
  -H "content-type: application/json" \\
  -d '{
    "max_tokens": 500,
    "messages": [{
      "role": "user",
      "content": "Text Sarah Jones. She owes me $4,200."
    }]
  }'`,
  },
]

const EXTRAS = [
  {
    title: 'A receipt with every answer',
    body: 'See exactly what Claude was given, and how much was hidden. Log it, show it to your users, or test on it.',
    code: `"zlaude": {
  "hidden": { "NAME": 1, "AMOUNT": 1 },
  "unsure": [],
  "sent": "Text [NAME_1]. She owes me [AMOUNT_1].",
  "left_today": 19
}`,
  },
  {
    title: 'It tells you when it is not sure',
    body: 'A name is easy. But “34” or “nurse” can point to someone too, and sometimes Claude needs to know it. You get a list of those, so you can ask your user. Or set it to hide them all.',
    code: `"I'm a 34 year old nurse in Lisbon"

"unsure": ["34", "nurse", "Lisbon"]

// or hide those too
"zlaude": { "unsure": "hide" }`,
  },
  {
    title: 'An API that says no',
    body: 'In strict mode a message with personal details is refused, not cleaned. You learn that your app leaks before anyone else does, and it costs nothing.',
    code: `"zlaude": { "privacy": "strict" }

422  Not sent. This still holds
     personal details: NAME, PHONE.`,
  },
  {
    title: 'Your own secrets too',
    body: 'Your user highlighted something? Put it in hide. It works for words only you know are private too, like a project name. Or let Claude see amounts when it has to do the maths.',
    code: `"zlaude": {
  "hide": ["Project Falcon"],
  "show": ["AMOUNT"]
}`,
  },
  {
    title: 'Only the black bars',
    body: 'Using another AI? Send a text to /v1/mask and get it back with labels, plus the list to put the real words back. Does not use up your calls.',
    code: `POST /api/v1/mask
{ "text": "Call Sarah Jones" }

{ "text": "Call [NAME_1]",
  "labels": { "[NAME_1]": "Sarah Jones" },
  "hidden": { "NAME": 1 },
  "unsure": [] }`,
  },
]

const RULES: [string, string][] = [
  ['Speed limit', `${API_PER_MINUTE} calls a minute for each key. Failed answers are not counted.`],
  ['Size', '24,000 characters in, with the history counted. Up to 1,500 tokens out.'],
  ['Shared pool', 'The API uses a part of the same daily pool as the chat. When it is empty, it opens again at midnight UTC.'],
  ['Your key', `Works for ${API_KEY_DAYS} days, as long as the wallet still holds the coin. One key for each wallet. Check it on GET /api/v1/usage.`],
  ['Not yet', 'Images, files and tools are refused. temperature, top_p and stop are ignored. model can be anything, you get the one we run.'],
]

const HONEST: [string, string][] = [
  [
    'We are in the middle.',
    'In the chat, the hiding happens on your own device. With the API it happens on our server, so the real text passes through its memory. We do not store it and do not log it. If that is not good enough, hide it yourself and use strict mode.',
  ],
  [
    'We can tell which wallet is calling.',
    'The chat uses blind passes, the API uses a key. We do not keep a list of keys. The wallet address is locked inside the key itself, and we open it when you call, to check that you still hold the coin.',
  ],
  [
    'It can miss something.',
    'Rare names in lower case, nicknames and small companies can slip through, and unsure does not catch everything. Read the receipt, and put what you know is private in hide.',
  ],
  [
    'The hidden version is still read by others.',
    'It goes through a relay, an outside company that says it keeps text logs for up to 2 months, and then to Anthropic. Do not use it for health records or anything the law protects.',
  ],
]

const heading = 'big text-[clamp(34px,4.6vw,62px)]'

export default function ApiPage() {
  return (
    <>
      <div className="overflow-hidden bg-gold">
        <Header />
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] items-end gap-x-8 px-5 pt-6 sm:px-8 sm:pt-10 md:grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)]">
          <div className="pb-8 md:pb-16">
            <h1 className="big text-[clamp(38px,6.4vw,84px)]">
              <span className="block">claude for your app.</span> <span className="block">without the names.</span>
            </h1>
            <p className="mt-6 max-w-[46ch] text-[18px] leading-[1.4] sm:text-[21px]">
              Your users write like normal. Claude gets labels. Your app gets the real words back. You change one line.
            </p>
          </div>
          <Mascot covered className="-mb-[2px] ml-auto w-[44%] md:w-full" />
        </div>
      </div>

      <main>
        <section id="key" className="scroll-mt-4 bg-cream">
          <div className="mx-auto w-full max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20">
            <ApiDesk />
          </div>
        </section>

        <section className="bg-[#fdab55]">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
            <div>
              <h2 className={heading}>one line. that&apos;s the setup.</h2>
              <p className="mt-6 max-w-[40ch] text-[18px]">
                It speaks the same language as the packages from Anthropic and OpenAI. Streaming works, and names come back whole even when the answer arrives in bits.
              </p>
            </div>
            <CodeTabs samples={START} label="Language" />
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <h2 className={`${heading} mb-10`}>what else it does</h2>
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
        </section>

        <section id="limits" className="scroll-mt-4 bg-gold">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-2">
            <div>
              <h2 className={heading}>how much you get</h2>
              <dl className="mt-8 border-t-[3px] border-ink text-[18px]">
                {[...HOLDER_TIERS].reverse().map((tier) => (
                  <div key={tier.coins} className="flex items-baseline justify-between gap-4 border-b-[3px] border-ink py-3">
                    <dt><strong>{tier.coins.toLocaleString('en-US')}</strong> <span className="text-[15px]">$ZLAUDE</span></dt>
                    <dd className="text-right font-bold">{tier.messages} calls a day</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-[15px]">On top of your messages in the chat.</p>
            </div>
            <dl className="space-y-5">
              {RULES.map(([title, body]) => (
                <div key={title}>
                  <dt className="font-bold">{title}</dt>
                  <dd className="max-w-[56ch]">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <h2 className={`${heading} mb-10`}>read this before you build</h2>
          <dl>
            {HONEST.map(([title, body]) => (
              <div key={title} className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-2 border-t-[3px] border-ink py-6 md:grid-cols-2">
                <dt className="text-[24px] font-bold leading-snug tracking-[-0.025em]">{title}</dt>
                <dd className="max-w-[58ch]">{body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <Footer />
    </>
  )
}
