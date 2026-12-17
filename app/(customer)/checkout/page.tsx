import { Suspense } from 'react'
import { getActiveWilayas } from '@/lib/data/storefront'
import CheckoutForm from './CheckoutForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Commande COD' }

export default async function CheckoutPage() {
  const wilayas = await getActiveWilayas()

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-zinc-400">
          Chargement du checkout...
        </div>
      }
    >
      <CheckoutForm wilayas={wilayas} />
    </Suspense>
  )
}
