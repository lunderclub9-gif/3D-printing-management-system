'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Trash2, ShoppingBag, ArrowRight, Plus, Sparkles } from 'lucide-react'
import { useCartStore } from '@/stores/cart.store'
import { formatCurrency } from '@/lib/utils/format'

interface CrossSellProduct {
  id: string
  slug: string
  name: string
  basePrice: number
  salePrice: number | null
  imageUrl: string | null
}

export default function CartPage() {
  const { items, removeItem, updateQuantity, addItem, total } = useCartStore()
  const [crossSells, setCrossSells] = useState<CrossSellProduct[]>([])

  useEffect(() => {
    const ids = items.map((i) => i.productId).join(',')
    fetch(`/api/cross-sells?ids=${encodeURIComponent(ids)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setCrossSells(json.data)
      })
      .catch(() => {})
  }, [items])

  if (items.length === 0) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#111114]">
          <ShoppingBag className="h-8 w-8 text-zinc-500" />
        </div>
        <h1 className="text-2xl font-extrabold text-white">Votre panier est vide</h1>
        <p className="max-w-md text-sm text-zinc-400">
          Parcourez notre catalogue de pièces 3D ou créez un devis sur mesure avec votre fichier
          STL.
        </p>
        <div className="flex gap-3 pt-2">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white hover:bg-blue-500"
          >
            Voir la boutique <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/sur-mesure"
            className="rounded-xl border border-white/15 bg-[#111114] px-5 py-3 text-sm font-semibold text-white hover:bg-white/5"
          >
            Sur Mesure 3D
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-black tracking-tight text-white">Votre Panier</h1>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => {
            const key = item.key ?? item.productId
            const variantEntries = item.selectedVariants
              ? Object.entries(item.selectedVariants)
              : []
            return (
              <div
                key={key}
                className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-4"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-950">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                      3D
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-white">{item.name}</p>
                  {item.packLabel && (
                    <p className="text-xs font-semibold text-[#3B82F6]">{item.packLabel}</p>
                  )}
                  {variantEntries.length > 0 && (
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {variantEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-zinc-400">{formatCurrency(item.price)} / u</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#09090B] text-zinc-300 hover:bg-white/10"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, item.quantity + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#09090B] text-zinc-300 hover:bg-white/10"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-white">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeItem(key)}
                    className="mt-2 text-zinc-500 transition hover:text-[#EF4444]"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}

          {crossSells.length > 0 && (
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-blue-300 uppercase">
                  <Sparkles className="h-4 w-4 text-[#3B82F6]" /> Produits complémentaires
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                  +0 DA de frais de livraison supplémentaires
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {crossSells.slice(0, 4).map((cs) => {
                  const price = cs.salePrice ?? cs.basePrice
                  return (
                    <div
                      key={cs.id}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#111114] p-2.5"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-950">
                        {cs.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cs.imageUrl}
                            alt={cs.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-white">{cs.name}</p>
                        <p className="text-xs font-bold text-[#3B82F6]">{formatCurrency(price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            productId: cs.id,
                            slug: cs.slug,
                            name: cs.name,
                            price,
                            imageUrl: cs.imageUrl,
                            quantity: 1,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#3B82F6] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <Plus className="h-3.5 w-3.5" /> Ajouter
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
            <h2 className="mb-4 text-lg font-extrabold text-white">Récapitulatif</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total</span>
                <span className="font-semibold text-white">{formatCurrency(total())}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Livraison</span>
                <span>Calculée au checkout (58 Wilayas)</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-black text-white">
                <span>Sous-total estimé</span>
                <span className="text-[#3B82F6]">{formatCurrency(total())}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-500"
            >
              Finaliser la commande COD <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
