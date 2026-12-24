import Link from 'next/link'
import { CoinAddress } from '@/components/CoinAddress'
import { Crowd } from '@/components/Crowd'
import { FeedScene } from '@/components/FeedScene'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { HeroDemo } from '@/components/HeroDemo'
import { LookThrough } from '@/components/LookThrough'
import { MIN_COINS } from '@/lib/limits'

export default function Home() {
  return (
    <>
      <div className="bg-gold">
        <Header />
        <main className="mx-auto w-full max-w-[1240px] px-5 pb-16 pt-6 sm:px-8 sm:pb-24 sm:pt-10">
          <HeroDemo>
            <h1 className="big text-[clamp(41px,6.5vw,92px)]">
              <span className="block">claude knows</span> <span className="block">your secrets.</span> <span className="block">it doesn&apos;t need</span>{' '}
              <span className="block">your name.</span>
            </h1>
            <p className="mt-5 max-w-[40ch] text-[18px] leading-[1.4] sm:mt-7 sm:text-[21px]">
              Use Claude with no account. What says who you are goes black before it leaves your screen.
            </p>
          </HeroDemo>
        </main>
      </div>

      <section className="overflow-hidden bg-ink pb-20 pt-20 text-cream sm:pb-28 sm:pt-28">
        <h2 className="big mx-auto max-w-[1240px] px-5 text-[clamp(40px,7vw,100px)] text-gold sm:px-8">
          privacy is dying, <span className="sm:block">one prompt at a time.</span>
        </h2>
        <div className="mx-auto mt-2 max-w-[1440px]">
          <FeedScene />
        </div>
      </section>

      <section className="bg-cream">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
          <h2 className="big mb-10 text-[clamp(38px,5.6vw,78px)] sm:mb-14">read it with their eyes</h2>
          <LookThrough />
          <p className="mt-8 max-w-[62ch] text-dim">
            It can miss a name. Look before you send, and highlight what it missed.{' '}
            <Link href="/how-it-works#limits" className="text-ink underline underline-offset-4">
              What it cannot do
            </Link>
          </p>
        </div>
      </section>

      <section className="overflow-hidden bg-gold pt-20 sm:pt-28">
        <div className="mx-auto w-full max-w-[1240px] px-5 text-center sm:px-8">
          <h2 className="big text-[clamp(40px,7vw,100px)]">
            hold the coin. use claude. <span className="sm:block">nobody knows it&apos;s you.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[56ch] text-[18px] leading-[1.45] sm:text-[20px]">
            Hold {MIN_COINS.toLocaleString('en-US')} $ZLAUDE, that is 0.2%, and you get Claude messages every day. The chat never sees which wallet is asking.
          </p>
          <CoinAddress className="mx-auto mt-8 max-w-[720px]" />
        </div>
        <Crowd />
      </section>
      <Footer />
    </>
  )
}
