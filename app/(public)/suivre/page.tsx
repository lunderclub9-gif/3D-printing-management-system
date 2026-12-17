import { Suspense } from 'react'
import TrackOrderClient from '@/components/orders/TrackOrderClient'

export const metadata = {
  title: 'Suivre ma commande',
  description: 'Suivez l’avancement de votre impression et livraison en temps réel.',
}

export default function SuivrePage() {
  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <div className="border-b border-white/[0.08] bg-[#111114]/60">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-widest text-[#3B82F6] uppercase">
            Suivi temps réel
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">Suivre ma commande</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Entrez votre code commande (ex : LND-XXXX) ou votre numéro de téléphone algérien.
          </p>
        </div>
      </div>

      <Suspense
        fallback={<div className="py-16 text-center text-sm text-zinc-400">Chargement...</div>}
      >
        <TrackOrderClient />
      </Suspense>
    </div>
  )
}
