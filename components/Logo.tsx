/** "Zlaude" with everything after the Z blacked out. Pointing at it lifts the bar. */
export function Wordmark({ className = 'text-[27px]' }: { className?: string }) {
  return (
    <span className={`logo inline-flex items-center font-bold leading-none tracking-[-0.045em] ${className}`} aria-hidden="true">
      Z
      <span className="relative ml-[0.03em]">
        laude
        <span className="logo-bar absolute inset-x-0 bottom-[0.06em] top-[0.06em] rounded-[2px] bg-current" />
      </span>
    </span>
  )
}

export function XLogo({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zM17.083 19.77h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}
