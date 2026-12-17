'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createContext, useContext, useState } from 'react'
import type { PublicSiteSettings } from '@/lib/data/storefront'
import CartDrawer from '@/components/cart/CartDrawer'

const DEFAULT_SETTINGS: PublicSiteSettings = {
  id: 'default',
  announcementText: 'Livraison 58 Wilayas · Paiement à la livraison (COD)',
  announcementEnabled: true,
  heroBadge: "LUNDER'S 3D STUDIO · ALGÉRIE",
  heroTitle: "LUNDER'S 3D STUDIO",
  heroSubtitle:
    'Décoration gaming, accessoires tech et pièces sur mesure imprimées en 3D haute précision.',
  heroCtaLabel: 'Découvrir la boutique',
  heroCtaHref: '/products',
  heroImageUrl: null,
  heroFeaturedProductId: null,
  compareTitle: 'De votre fichier 3D brut à la pièce finie',
  compareSubtitle: 'Comparatif réel entre modèle brut et impression finale PLA/PETG.',
  beforeImageUrl: null,
  beforeLabel: 'Modèle brut',
  afterImageUrl: null,
  afterLabel: "Finition Studio Lunder's",
  whatsappNumber: '213791542762',
  instagramUrl: 'https://instagram.com/lunders3dstudio',
  tiktokUrl: 'https://tiktok.com/@lunders3dstudio',
  metaPixelId: null,
  tiktokPixelId: null,
}

const SiteSettingsContext = createContext<PublicSiteSettings>(DEFAULT_SETTINGS)

export function useSiteSettings() {
  return useContext(SiteSettingsContext)
}

export default function Providers({
  children,
  siteSettings,
}: {
  children: React.ReactNode
  siteSettings?: PublicSiteSettings
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60 * 1000, retry: 1 },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <SiteSettingsContext.Provider value={siteSettings ?? DEFAULT_SETTINGS}>
        {children}
        <CartDrawer />
      </SiteSettingsContext.Provider>
    </QueryClientProvider>
  )
}
