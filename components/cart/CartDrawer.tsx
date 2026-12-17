'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { X, Trash2, ShoppingBag, ArrowRight, Plus, Sparkles } from 'lucide-react'
import { useCartStore } from '@/stores/cart.store'
import { formatCurrency } from '@/lib/utils/format'

interface CrossSellProduct {
  id: string
  slug: string
  name: string
  basePrice: number
  salePrice: number | null
  imageUrl: string | null
  categoryName: string
}

export default function CartDrawer() {
  const { items, isOpen, closeDrawer, removeItem, updateQuantity, addItem, total } = useCartStore()
  const [crossSells, setCrossSells] = useState<CrossSellProduct[]>([])

  useEffect(() => {
    if (!isOpen) return
    const ids = items.map((i) => i.productId).join(',')
    fetch(`/api/cross-sells?ids=${encodeURIComponent(ids)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setCrossSells(json.data)
      })
      .catch(() => {})
  }, [isOpen, items])

  if (!isOpen) return null

  const subtotal = total()

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#09090B] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#3B82F6]" />
            <h2 className="text-base font-bold tracking-tight text-white">Votre Panier</h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Fermer le panier"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#111114]">
                <ShoppingBag className="h-8 w-8 text-zinc-500" />
              </div>
              <div>
                <p className="font-semibold text-white">Votre panier est vide</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Explorez nos créations 3D ou importez votre fichier STL.
                </p>
              </div>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Voir la boutique <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const key = item.key ?? item.productId
                const variantEntries = item.selectedVariants
                  ? Object.entries(item.selectedVariants)
                  : []
                return (
                  <div
                    key={key}
                    className="flex gap-3 rounded-xl border border-white/10 bg-[#111114] p-3"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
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
                      <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                      {item.packLabel && (
                        <p className="mt-0.5 text-xs font-medium text-[#3B82F6]">
                          {item.packLabel}
                        </p>
                      )}
                      {variantEntries.length > 0 && (
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {variantEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-zinc-900 text-xs text-zinc-300 hover:bg-white/10"
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-xs font-semibold text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-zinc-900 text-xs text-zinc-300 hover:bg-white/10"
                          >
                            +
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(key)}
                            className="text-zinc-500 transition hover:text-[#EF4444]"
                            aria-label="Retirer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Cross-sell block */}
              {crossSells.length > 0 && (
                <div className="mt-6 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3.5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                      <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
                      Complétez votre commande
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      +0 DA livraison sup.
                    </span>
                  </div>
                  <div className="space-y-2">
                    {crossSells.slice(0, 3).map((cs) => {
                      const price = cs.salePrice ?? cs.basePrice
                      return (
                        <div
                          key={cs.id}
                          className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#111114] p-2"
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-zinc-900">
                            {cs.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cs.imageUrl}
                                alt={cs.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] text-zinc-600">
                                3D
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-white">{cs.name}</p>
                            <p className="text-xs font-bold text-[#3B82F6]">
                              {formatCurrency(price)}
                            </p>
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
                            className="inline-flex items-center gap-1 rounded-lg bg-[#3B82F6] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                          >
                            <Plus className="h-3 w-3" /> Ajouter
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#111114] p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-zinc-400">Sous-total</span>
              <span className="text-lg font-bold text-white">{formatCurrency(subtotal)}</span>
            </div>
            <p className="mb-4 text-xs text-zinc-400">
              Frais de livraison calculés à l’étape suivante selon votre Wilaya (58 Wilayas COD).
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Voir panier
              </Link>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#3B82F6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Commander <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
