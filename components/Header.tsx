import Link from 'next/link'
import { brand, githubUrl, socialUrl } from '@/lib/brand'
import { GitHubLogo, Wordmark, XLogo } from './Logo'

export function Header() {
  return (
    <header className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center gap-2 px-5 sm:px-8">
      <Link href="/" aria-label={`${brand.name}, front page`} className="mr-auto rounded-sm py-2">
        <Wordmark />
      </Link>
      <nav aria-label="Main" className="flex items-center">
        <Link href="/how-it-works" className="whitespace-nowrap px-2 py-3 text-[15px] font-medium underline-offset-4 hover:underline max-[360px]:hidden sm:px-3">
          How it works
        </Link>
        <Link href="/api" className="px-3 py-3 text-[15px] font-medium underline-offset-4 hover:underline max-sm:hidden">
          API
        </Link>
        <Link href="/sdk" className="px-3 py-3 text-[15px] font-medium underline-offset-4 hover:underline max-sm:hidden">
          SDK
        </Link>
        {githubUrl && (
          <a href={githubUrl} target="_blank" rel="noreferrer noopener" aria-label={`${brand.name} on GitHub`} className="inline-flex size-11 items-center justify-center">
            <GitHubLogo />
          </a>
        )}
        {socialUrl && (
          <a href={socialUrl} target="_blank" rel="noreferrer noopener" aria-label={`${brand.name} on X`} className="inline-flex size-11 items-center justify-center max-[400px]:hidden">
            <XLogo />
          </a>
        )}
      </nav>
      <Link href="/chat" className="inline-flex h-11 shrink-0 items-center whitespace-nowrap bg-ink px-4 sm:px-5 text-[15px] font-medium text-paper transition-transform duration-200 ease-out hover:-translate-y-0.5">
        Open chat
      </Link>
    </header>
  )
}
