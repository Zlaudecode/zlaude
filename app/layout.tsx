import type { Metadata, Viewport } from 'next'
import { Schibsted_Grotesk } from 'next/font/google'
import './globals.css'
import { brand } from '@/lib/brand'

const schibsted = Schibsted_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-schibsted' })

const title = `${brand.name}: ${brand.tagline}`

export const metadata: Metadata = {
  metadataBase: new URL(brand.baseUrl),
  title: { default: title, template: `%s, ${brand.name}` },
  description: brand.description,
  openGraph: { title, description: brand.description, url: '/', siteName: brand.name, type: 'website' },
  twitter: {
    card: 'summary_large_image',
    title,
    description: brand.description,
    ...(brand.socialHandle ? { creator: `@${brand.socialHandle}` } : {}),
  },
}

export const viewport: Viewport = { themeColor: '#ffc42e' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={schibsted.variable}>
      <body className="overflow-x-clip">{children}</body>
    </html>
  )
}
