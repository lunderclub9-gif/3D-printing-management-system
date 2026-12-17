import CatalogClient from '@/components/products/CatalogClient'
import { getActiveCategories } from '@/lib/data/products'
import { getStorefrontProducts } from '@/lib/data/storefront'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Boutique 3D',
  description:
    'Explorez tous nos produits imprimés en 3D : décoration gaming, accessoires bureau, porte-clés personnalisés et paiement à la livraison 58 wilayas.',
}

type Props = {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>
}

export default async function ProductsPage({ searchParams }: Props) {
  const { category, sort = 'newest', q } = await searchParams

  const [categories, products] = await Promise.all([
    getActiveCategories(),
    getStorefrontProducts({ sort: 'newest' }),
  ])

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <div className="border-b border-white/[0.08] bg-[#111114]/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-widest text-[#3B82F6] uppercase">
            Catalogue Studio
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">Boutique 3D</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Créations imprimées en Algérie · Paiement à la livraison dans les 58 wilayas
          </p>
        </div>
      </div>

      <CatalogClient
        initialProducts={products}
        categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
        initialCategory={category ?? 'all'}
        initialSort={sort}
        initialQuery={q ?? ''}
      />
    </div>
  )
}
