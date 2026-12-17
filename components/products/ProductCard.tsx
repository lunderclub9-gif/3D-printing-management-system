'use client'

import Link from 'next/link'
import { ShoppingCart, Star, Film } from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'
import { useCartStore } from '@/stores/cart.store'

export interface ProductCardProps {
  id: string
  slug: string
  name: string
  basePrice: number
  salePrice?: number | null
  imageUrl?: string | null
  videoUrl?: string | null
  rating?: number
  reviewCount?: number
  isNew?: boolean
  isNewArrival?: boolean
  isBestSeller?: boolean
  isFeatured?: boolean
  badge?: string | null
  stockStatus?: string
  category?: string | { name: string }
}

export default function ProductCard({
  id,
  slug,
  name,
  basePrice,
  salePrice,
  imageUrl,
  videoUrl,
  rating = 0,
  reviewCount = 0,
  isNew = false,
  isNewArrival = false,
  isBestSeller = false,
  isFeatured = false,
  badge,
  stockStatus = 'IN_STOCK',
  category,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem)
  const displayPrice = salePrice ?? basePrice
  const hasDiscount = !!salePrice && salePrice < basePrice
  const discountPct = hasDiscount ? Math.round(((basePrice - displayPrice) / basePrice) * 100) : 0
  const categoryLabel = typeof category === 'string' ? category : category?.name
  const isOut = stockStatus === 'OUT_OF_STOCK'
  const showNew = isNewArrival || isNew || badge === 'NEW'
  const showBest = isBestSeller || isFeatured || badge === 'BEST_SELLER'

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOut) return
    addItem({
      productId: id,
      slug,
      name,
      price: displayPrice,
      imageUrl: imageUrl ?? null,
      quantity: 1,
    })
  }

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114] transition-all duration-300 hover:border-blue-500/40 hover:shadow-xl hover:shadow-blue-500/5">
      {/* Badges */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
        {hasDiscount && (
          <span className="rounded-full bg-[#EF4444] px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
            -{discountPct}%
          </span>
        )}
        {showBest && (
          <span className="rounded-full bg-[#3B82F6] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
            Best-seller
          </span>
        )}
        {showNew && (
          <span className="rounded-full border border-blue-400/30 bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300 backdrop-blur">
            Nouveau
          </span>
        )}
      </div>

      {/* Stock / Video indicators */}
      <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {videoUrl && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-black/70 text-zinc-200 backdrop-blur">
            <Film className="h-3 w-3" />
          </span>
        )}
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur ${
            isOut
              ? 'border border-red-500/40 bg-red-500/20 text-red-300'
              : stockStatus === 'LOW_STOCK'
                ? 'border border-amber-500/40 bg-amber-500/20 text-amber-300'
                : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {isOut ? 'Rupture' : stockStatus === 'LOW_STOCK' ? 'Stock limité' : 'En stock'}
        </span>
      </div>

      {/* Image */}
      <Link href={`/products/${slug}`} className="block overflow-hidden bg-zinc-950">
        <div className="relative aspect-square">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 text-zinc-600">
              <span className="text-xs font-bold tracking-widest uppercase">LUNDER&apos;S 3D</span>
            </div>
          )}
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        {categoryLabel && (
          <p className="mb-1 text-[11px] font-semibold tracking-wider text-[#3B82F6] uppercase">
            {categoryLabel}
          </p>
        )}
        <Link href={`/products/${slug}`}>
          <h3 className="line-clamp-2 text-sm font-semibold text-white transition-colors group-hover:text-blue-400 sm:text-base">
            {name}
          </h3>
        </Link>

        {reviewCount > 0 && (
          <div className="mt-1.5 flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-medium text-zinc-200">{rating.toFixed(1)}</span>
            <span className="text-xs text-zinc-500">({reviewCount})</span>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-base font-extrabold text-white sm:text-lg">
              {formatCurrency(displayPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-zinc-500 line-through">
                {formatCurrency(basePrice)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={isOut}
            onClick={handleQuickAdd}
            title={isOut ? 'Rupture de stock' : 'Ajouter au panier'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3B82F6] text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
