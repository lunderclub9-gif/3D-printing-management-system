import { getActiveWilayas } from '@/lib/data/storefront'
import SurMesureClient from '@/components/3d/SurMesureClient'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Sur Mesure 3D',
  description:
    'Importez votre fichier .STL, .OBJ ou .3MF, visualisez-le en 3D dans le navigateur et recevez un devis d’impression 3D en Algérie.',
}

export default async function SurMesurePage() {
  const wilayas = await getActiveWilayas()

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <div className="border-b border-white/[0.08] bg-[#111114]/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[11px] font-bold tracking-widest text-[#3B82F6] uppercase">
            Atelier Sur Mesure 3D
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
            Imprimez votre modèle 3D
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Chargez un fichier <strong className="text-zinc-200">.STL</strong>,{' '}
            <strong className="text-zinc-200">.OBJ</strong> ou{' '}
            <strong className="text-zinc-200">.3MF</strong> (max 25 Mo), inspectez-le dans la
            visionneuse 3D et demandez un devis gratuit en DA.
          </p>
        </div>
      </div>

      <SurMesureClient wilayas={wilayas} />
    </div>
  )
}
