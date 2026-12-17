'use client'

import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import ProductCard, { type ProductCardProps } from '@/components/products/ProductCard'

interface CategoryOption {
  id: string
  name: string
  slug: string
}

interface CatalogClientProps {
  initialProducts: ProductCardProps[]
  categories: CategoryOption[]
  initialCategory?: string
  initialSort?: string
  initialQuery?: string
}

export default function CatalogClient({
  initialProducts,
  categories,
  initialCategory = 'all',
  initialSort = 'newest',
  initialQuery = '',
}: CatalogClientProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [sort, setSort] = useState(initialSort)
  const [query, setQuery] = useState(initialQuery)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = initialProducts.filter((p) => {
      const catSlug = typeof p.category === 'string' ? '' : ''
      void catSlug
      if (selectedCategory !== 'all') {
        const matchCat = categories.find((c) => c.slug === selectedCategory)
        const prodCatName = typeof p.category === 'string' ? p.category : p.category?.name
        if (matchCat && prodCatName !== matchCat.name) return false
      }
      if (q && !p.name.toLowerCase().includes(q)) {
        return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.basePrice
      const priceB = b.salePrice ?? b.basePrice
      if (sort === 'price-asc') return priceA - priceB
      if (sort === 'price-desc') return priceB - priceA
      if (sort === 'featured') {
        return (
          Number(Boolean(b.isBestSeller || b.isFeatured)) -
          Number(Boolean(a.isBestSeller || a.isFeatured))
        )
      }
      return 0
    })
  }, [initialProducts, categories, selectedCategory, sort, query])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Search & Sort bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit 3D (ex: CS2, lampe, support)..."
            className="h-11 w-full rounded-xl border border-white/10 bg-[#111114] pr-10 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#3B82F6] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-white"
              aria-label="Effacer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 rounded-xl border border-white/10 bg-[#111114] px-3.5 text-sm font-medium text-white focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="newest">Nouveautés</option>
            <option value="featured">Best-sellers</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
          </select>
        </div>
      </div>

      {/* Category pills */}
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
            selectedCategory === 'all'
              ? 'bg-[#3B82F6] text-white'
              : 'border border-white/10 bg-[#111114] text-zinc-300 hover:border-blue-500/40 hover:text-white'
          }`}
        >
          Tous ({initialProducts.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              selectedCategory === cat.slug
                ? 'bg-[#3B82F6] text-white'
                : 'border border-white/10 bg-[#111114] text-zinc-300 hover:border-blue-500/40 hover:text-white'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <p className="mt-5 mb-6 text-xs font-medium text-zinc-400">
        {filtered.length} produit{filtered.length !== 1 ? 's' : ''} affiché
        {filtered.length !== 1 ? 's' : ''}
      </p>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] py-16 text-center">
          <p className="text-base font-semibold text-white">Aucun produit trouvé</p>
          <p className="mt-1 text-sm text-zinc-400">
            Essayez un autre mot-clé ou réinitialisez les filtres.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setSelectedCategory('all')
            }}
            className="mt-4 rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Réinitialiser
          </button>
        </div>
      )}
    </div>
  )
}
