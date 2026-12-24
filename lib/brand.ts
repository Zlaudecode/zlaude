export const brand = {
  name: 'Zlaude',
  tagline: 'Claude without your name on it',
  description:
    'Use Claude with no account. Your name, your numbers and your wallet go black in your browser, before anything is sent.',
  /** Vercel fills this in, and it follows along when a domain is connected. */
  baseUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000',
  /** Without the @. Empty hides the X link everywhere. */
  socialHandle: 'zlaudedotfun',
  /** The address shown on the site, with the buy links. Empty hides it. The chat checks COIN_MINT, see lib/holders.ts. */
  coinMint: process.env.NEXT_PUBLIC_COIN_MINT ?? '',
  /** How much of the creator fees pays for messages, like '50%'. Must be filled in before the coin launches. */
  feeShare: '',
} as const

export const buyUrl = brand.coinMint ? `https://jup.ag/tokens/${brand.coinMint}` : ''

export const socialUrl = brand.socialHandle ? `https://x.com/${brand.socialHandle}` : ''

/** The public repo. Empty hides the GitHub link. */
export const githubUrl = 'https://github.com/Zlaudecode/zlaude'
