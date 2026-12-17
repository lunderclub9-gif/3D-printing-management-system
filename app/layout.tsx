import type { Metadata } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import Providers from './providers'
import PageTracker from '@/components/layout/PageTracker'
import AdPixels from '@/components/analytics/AdPixels'
import { getSiteSettings, type PublicSiteSettings } from '@/lib/data/storefront'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: "LUNDER'S 3D STUDIO | Impression 3D & Boutique Algérie",
    template: "%s | LUNDER'S 3D STUDIO",
  },
  description:
    'Boutique algérienne d’impression 3D haute précision — décoration gaming, accessoires tech, impression sur mesure STL/OBJ/3MF et paiement à la livraison 58 wilayas.',
  keywords: [
    'impression 3D Algérie',
    "Lunder's 3D Studio",
    'COD 58 wilayas',
    'impression STL',
    'PLA PETG',
  ],
  authors: [{ name: "LUNDER'S 3D STUDIO" }],
  openGraph: {
    type: 'website',
    locale: 'fr_DZ',
    siteName: "LUNDER'S 3D STUDIO",
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings: PublicSiteSettings | undefined
  try {
    settings = await getSiteSettings()
  } catch {
    settings = undefined
  }

  return (
    <html lang="fr" className={`${jakarta.variable} dark h-full`}>
      <body className="flex min-h-full flex-col bg-[#09090B] text-zinc-100 antialiased">
        <AdPixels metaPixelId={settings?.metaPixelId} tiktokPixelId={settings?.tiktokPixelId} />
        <Providers siteSettings={settings}>
          <PageTracker />
          {children}
        </Providers>
      </body>
    </html>
  )
}
