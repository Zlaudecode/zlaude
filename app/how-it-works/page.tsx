import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { CoinAddress } from '@/components/CoinAddress'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { BagHead } from '@/components/LookThrough'
import { Mascot } from '@/components/Mascot'
import { brand } from '@/lib/brand'
import { HOLDER_TIERS } from '@/lib/limits'

export const metadata: Metadata = {
  title: 'How it works',
  description: 'What goes black, what Claude gets, how the anonymous passes work, and what Zlaude cannot do.',
}

const bar = 'rounded-[2px] bg-ink px-[0.12em] text-cream'
const mark = 'rounded-[2px] bg-gold px-[0.12em]'

const STEPS = [
  {
    title: 'You write. Your browser blacks it out.',
    body: 'Names, amounts, wallets, passwords, seed phrases, addresses, workplaces and more, on your device while you type. If it is not sure about something, like your age or your job, it asks. Want to make something else private? Highlight it.',
    face: <BagHead />,
    says: (
      <>
        <span className={bar}>Sarah</span> owes me <span className={bar}>$4,200</span>
      </>
    ),
  },
  {
    title: 'Claude gets labels.',
    body: 'It can still write the text to her. It just never learns who she is.',
    face: <Mascot covered className="h-full w-full" />,
    says: (
      <>
        [NAME_1] owes me [AMOUNT_1]
      </>
    ),
  },
  {
    title: 'Your browser puts the real words back.',
    body: 'They turn yellow, so you can see which ones Claude never saw. The list of what means what stays in the tab.',
    face: <BagHead />,
    says: (
      <>
        Hey <span className={mark}>Sarah</span>, about the <span className={mark}>$4,200</span>
      </>
    ),
  },
]

const LIMITS = [
  {
    title: 'It can miss something.',
    body: 'Zlaude looks for patterns and known names. A rare name in lower case, a nickname or a small company can slip through. Always look at what Claude gets before you send.',
  },
  {
    title: 'Your story can still point to you.',
    body: 'If you write about the only bakery in a small town, blacking out your name does not help much. It asks about ages, jobs and towns, but only you know which details fit just you.',
  },
  {
    title: 'The black version is still read and stored by others.',
    body: 'It goes through a relay, an outside company that passes messages on to Claude and says it keeps text logs for up to 2 months. Then it goes to Anthropic, which has its own rules. We do not control either of them.',
  },
  {
    title: 'We see your IP address, like every website.',
    body: 'We turn it into a scrambled code to limit how many messages one connection can pick up. The code changes every day and is deleted within three days. Our host, Vercel, handles the traffic and sees the address too. Use a VPN or Tor if that matters to you.',
  },
  {
    title: 'We see which wallets pick up passes.',
    body: 'We have to, to check that they hold the coin. The pass itself says nothing about the wallet. But if you pick up passes and write a second later, and nobody else is here, timing can point to you.',
  },
  {
    title: 'The API hides on our server, not on your device.',
    body: 'Everything above is about the chat. If you use the API in your own app, the real text passes through our server, which hides it before it goes on. It is not stored or logged there.',
  },
  {
    title: 'Claude cannot count with a hidden number.',
    body: 'If you need help with the maths, tap the black bar so Claude can see that amount.',
  },
]

export default function HowItWorks() {
  return (
    <>
      <div className="overflow-hidden bg-gold">
        <Header />
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] items-end gap-x-8 px-5 pt-6 sm:px-8 sm:pt-10 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <h1 className="big text-[clamp(42px,7.4vw,104px)] md:pb-20">
            <span className="block">black on your side.</span> <span className="block">labels on theirs.</span>
          </h1>
          <Mascot covered className="-mb-[2px] ml-auto mt-4 w-[52%] md:mt-0 md:w-full" />
        </div>
      </div>

      <main>
        <section className="bg-cream"><div className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <ol>
            {STEPS.map((step) => (
              <li key={step.title} className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-6 border-t-[3px] border-ink py-9 md:grid-cols-2 md:py-12">
                <div>
                  <h2 className="text-[clamp(27px,3.2vw,42px)] font-bold leading-[1.04] tracking-[-0.035em]">{step.title}</h2>
                  <p className="mt-4 max-w-[48ch] text-[18px]">{step.body}</p>
                </div>
                <div className="flex items-center gap-4 sm:gap-6">
                  <span className="aspect-square w-[96px] shrink-0 sm:w-[150px]">{step.face}</span>
                  <p className="min-w-0 flex-1 break-words border-[3px] border-ink bg-paper px-4 py-4 text-[clamp(17px,1.9vw,24px)] font-semibold leading-[1.35] sm:px-6 sm:py-6">
                    {step.says}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div></section>

        <section id="passes" className="bg-[#fdab55]">
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] items-center md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <Image
              src="/stamp.webp"
              loading="eager"
              width={1400}
              height={1050}
              alt="The mascot, with a black bar over its eyes, stamps sealed envelopes from a person with a paper bag over the head."
              className="passes-art h-auto w-full"
              sizes="(min-width: 768px) 55vw, 100vw"
            />
            <div className="px-5 pb-16 sm:px-8 md:py-16 md:pl-4">
              <h2 className="big text-[clamp(36px,4.6vw,64px)]">no account. so how do we count?</h2>
              <div className="mt-6 max-w-[50ch] space-y-4 text-[18px]">
                <p>
                  Your wallet shows once a day that it holds the coin. Your browser then makes random passes and seals each one in an envelope. We stamp the
                  envelopes without seeing inside. You take the passes out, and the stamp is on them.
                </p>
                <p>One message costs one pass. We can see that we stamped it. We cannot see who it was for.</p>
                <p className="text-[15px]">It is called blind signatures, and it is an open standard: RFC 9474.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="limits" className="mx-auto w-full max-w-[1240px] scroll-mt-4 px-5 py-16 sm:px-8 sm:py-24">
          <h2 className="big mb-10 text-[clamp(34px,4.6vw,62px)]">what it cannot do</h2>
          <dl>
            {LIMITS.map((limit) => (
              <div key={limit.title} className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-2 border-t-[3px] border-ink py-6 md:grid-cols-2">
                <dt className="text-[24px] font-bold leading-snug tracking-[-0.025em]">{limit.title}</dt>
                <dd className="max-w-[58ch]">{limit.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="coin" className="bg-gold">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-10 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-2 md:gap-16">
            <h2 className="big text-[clamp(34px,4.6vw,62px)]">what the coin is for</h2>
            <div className="max-w-[58ch] space-y-4 text-[18px]">
              <p>Claude costs money for every message, so the chat is for holders. The more you hold, the more you can write.</p>
              <dl className="border-t-[3px] border-ink">
                {[...HOLDER_TIERS].reverse().map((tier) => (
                  <div key={tier.coins} className="flex items-baseline justify-between gap-4 border-b-[3px] border-ink py-3">
                    <dt>
                      <strong>{tier.coins.toLocaleString('en-US')}</strong> <span className="text-[15px]">({tier.share})</span>
                    </dt>
                    <dd className="text-right font-bold">{tier.messages} a day</dd>
                  </div>
                ))}
              </dl>
              <p>
                Everyone shares one pool with a daily limit. When it is empty, the chat is closed until midnight UTC.{' '}
                {brand.feeShare
                  ? `${brand.feeShare} of the creator fees pays for the pool.`
                  : 'Creator fees pay for the pool.'}
              </p>
              <p>The coin can go to zero. It is a memecoin, not a subscription.</p>
              <CoinAddress />
              <Link href="/chat" className="mt-2 inline-flex h-12 items-center bg-ink px-6 font-semibold text-paper">
                Open chat
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
