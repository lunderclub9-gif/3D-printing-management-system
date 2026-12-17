import { Suspense } from 'react'
import { getActiveWilayas, getSiteSettings } from '@/lib/data/storefront'
import BeforeAfterSlider from '@/components/landing/BeforeAfterSlider'
import CheckoutForm from './CheckoutForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Commande COD' }

export default async function CheckoutPage() {
  const [wilayas, settings] = await Promise.all([getActiveWilayas(), getSiteSettings()])

  return (
    <>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-zinc-400">
            Chargement du checkout...
          </div>
        }
      >
        <CheckoutForm wilayas={wilayas} />
      </Suspense>

      {settings.beforeImageUrl && settings.afterImageUrl && (
        <div className="border-t border-white/[0.08]">
          <BeforeAfterSlider
            title={settings.compareTitle}
            subtitle={settings.compareSubtitle}
            beforeImageUrl={settings.beforeImageUrl}
            beforeLabel={settings.beforeLabel}
            afterImageUrl={settings.afterImageUrl}
            afterLabel={settings.afterLabel}
          />
        </div>
      )}
    </>
  )
}
