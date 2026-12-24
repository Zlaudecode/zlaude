import Link from 'next/link'
import { brand, githubUrl, socialUrl } from '@/lib/brand'
import { GitHubLogo, XLogo } from './Logo'

export function Footer() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-5 py-10 text-[14px] sm:px-8 md:flex-row md:items-end">
        <p className="mr-auto max-w-[58ch] text-paper/65">
          {brand.name} is independent. It is not made by, paid by or approved by Anthropic or Zcash. Claude is a trademark of Anthropic.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/chat" className="py-1 underline-offset-4 hover:underline">Chat</Link>
          <Link href="/api" className="py-1 underline-offset-4 hover:underline">API</Link>
          <Link href="/sdk" className="py-1 underline-offset-4 hover:underline">SDK</Link>
          <Link href="/how-it-works" className="py-1 underline-offset-4 hover:underline">How it works</Link>
          <Link href="/how-it-works#limits" className="py-1 underline-offset-4 hover:underline">Limits</Link>
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noreferrer noopener" aria-label={`${brand.name} on GitHub`} className="-my-2 inline-flex size-11 items-center justify-center transition-opacity hover:opacity-70">
              <GitHubLogo />
            </a>
          )}
          {socialUrl && (
            <a href={socialUrl} target="_blank" rel="noreferrer noopener" aria-label={`${brand.name} on X`} className="-my-2 -mr-3 inline-flex size-11 items-center justify-center transition-opacity hover:opacity-70">
              <XLogo />
            </a>
          )}
        </nav>
      </div>
    </footer>
  )
}
