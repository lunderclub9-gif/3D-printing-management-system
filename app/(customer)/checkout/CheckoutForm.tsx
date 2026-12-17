'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  ArrowRight,
} from 'lucide-react'
import { useCartStore } from '@/stores/cart.store'
import type { PublicWilaya } from '@/lib/data/storefront'
import { formatCurrency } from '@/lib/utils/format'
import { normalizeAlgerianPhone } from '@/lib/validations/cod'

interface CrossSellProduct {
  id: string
  slug: string
  name: string
  basePrice: number
  salePrice: number | null
  imageUrl: string | null
}

export default function CheckoutForm({ wilayas }: { wilayas: PublicWilaya[] }) {
  const { items, total, clearCart, addItem } = useCartStore()
  const [crossSells, setCrossSells] = useState<CrossSellProduct[]>([])

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [wilayaCode, setWilayaCode] = useState<number>(
    wilayas.find((w) => w.code === 16)?.code ?? wilayas[0]?.code ?? 16
  )
  const [commune, setCommune] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [deliveryType, setDeliveryType] = useState<'STOP_DESK' | 'HOME'>('STOP_DESK')
  const [notes, setNotes] = useState('')

  const [promoInput, setPromoInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountAmount: number } | null>(
    null
  )
  const [promoError, setPromoError] = useState('')
  const [promoLoading, setPromoLoading] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState<{ orderNumber: string; total: number } | null>(
    null
  )

  useEffect(() => {
    const ids = items.map((i) => i.productId).join(',')
    fetch(`/api/cross-sells?ids=${encodeURIComponent(ids)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setCrossSells(json.data)
      })
      .catch(() => {})
  }, [items])

  const subtotal = total()
  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.code === wilayaCode) ?? wilayas[0],
    [wilayas, wilayaCode]
  )
  const rawShipping = selectedWilaya
    ? deliveryType === 'STOP_DESK'
      ? selectedWilaya.stopDeskFee
      : selectedWilaya.homeDeliveryFee
    : 0
  const isFreeShipping =
    selectedWilaya?.freeShippingThreshold != null &&
    subtotal >= selectedWilaya.freeShippingThreshold
  const shippingFee = isFreeShipping ? 0 : rawShipping
  const discount = appliedPromo?.discountAmount ?? 0
  const finalTotal = Math.max(0, subtotal + shippingFee - discount)

  const handleApplyPromo = async () => {
    setPromoError('')
    if (!promoInput.trim()) return
    setPromoLoading(true)
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoInput.trim(), subtotal }),
      })
      const json = await res.json()
      if (!res.ok) {
        setAppliedPromo(null)
        setPromoError(json.error || 'Code promo invalide')
      } else {
        setAppliedPromo({ code: json.data.code, discountAmount: json.data.discountAmount })
      }
    } catch {
      setPromoError('Erreur de vérification promo')
    } finally {
      setPromoLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0) return
    setError('')

    const phone = normalizeAlgerianPhone(customerPhone)
    if (!/^0[567]\d{8}$/.test(phone)) {
      setError('Téléphone invalide : 10 chiffres commençant par 05, 06 ou 07.')
      return
    }
    if (!commune.trim()) {
      setError('Veuillez saisir ou choisir votre commune.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/orders/cod', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone: phone,
          wilayaCode,
          commune: commune.trim(),
          addressLine: addressLine.trim(),
          deliveryType,
          promoCode: appliedPromo?.code ?? null,
          notes: notes.trim() || null,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            packId: i.packId ?? null,
            selectedVariants: i.selectedVariants,
          })),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || 'Erreur lors de la commande.')
        return
      }
      clearCart()
      setConfirmation({ orderNumber: json.data.orderNumber, total: json.data.total })
    } catch {
      setError('Erreur réseau, veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  if (confirmation) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-emerald-500/30 bg-[#111114] p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-2xl font-black text-white">Commande confirmée !</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Votre code de suivi :{' '}
            <span className="rounded bg-blue-500/15 px-2.5 py-1 font-mono text-base font-bold text-[#3B82F6]">
              {confirmation.orderNumber}
            </span>
          </p>
          <p className="mt-2 text-sm text-zinc-300">
            Montant COD à la réception :{' '}
            <strong className="text-white">{formatCurrency(confirmation.total)}</strong>
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href={`/suivre?q=${encodeURIComponent(confirmation.orderNumber)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white hover:bg-blue-500"
            >
              Suivre ma commande <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products"
              className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/5"
            >
              Continuer
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <ShoppingBag className="h-14 w-14 text-zinc-600" />
        <h1 className="text-2xl font-extrabold text-white">Aucun article dans votre panier</h1>
        <Link
          href="/products"
          className="rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white hover:bg-blue-500"
        >
          Retour à la boutique
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold tracking-widest text-[#3B82F6] uppercase">
          Paiement à la livraison · 58 Wilayas
        </p>
        <h1 className="mt-1 text-3xl font-black text-white">Finaliser votre commande COD</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
            <h2 className="text-base font-extrabold text-white">1. Vos coordonnées</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Amine Benali"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Téléphone (05/06/07) *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0550 12 34 56"
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3.5 pl-9 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Wilaya *</label>
                <select
                  value={wilayaCode}
                  onChange={(e) => {
                    setWilayaCode(Number(e.target.value))
                    setCommune('')
                  }}
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                >
                  {wilayas.map((w) => (
                    <option key={w.code} value={w.code}>
                      {String(w.code).padStart(2, '0')} - {w.nameFr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Commune *</label>
                <input
                  type="text"
                  required
                  list={`checkout-communes-${wilayaCode}`}
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  placeholder="Choisir ou saisir la commune"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                <datalist id={`checkout-communes-${wilayaCode}`}>
                  {(selectedWilaya?.communes ?? []).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeliveryType('STOP_DESK')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  deliveryType === 'STOP_DESK'
                    ? 'border-[#3B82F6] bg-blue-500/15'
                    : 'border-white/10 bg-[#09090B]'
                }`}
              >
                <p className="text-xs font-bold text-white">Stop Desk (Bureau)</p>
                <p className="mt-0.5 text-sm font-extrabold text-[#3B82F6]">
                  {selectedWilaya ? formatCurrency(selectedWilaya.stopDeskFee) : '—'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryType('HOME')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  deliveryType === 'HOME'
                    ? 'border-[#3B82F6] bg-blue-500/15'
                    : 'border-white/10 bg-[#09090B]'
                }`}
              >
                <p className="text-xs font-bold text-white">Livraison à domicile</p>
                <p className="mt-0.5 text-sm font-extrabold text-[#3B82F6]">
                  {selectedWilaya ? formatCurrency(selectedWilaya.homeDeliveryFee) : '—'}
                </p>
              </button>
            </div>

            {deliveryType === 'HOME' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Adresse complète
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Cité, rue, bâtiment..."
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3.5 pl-9 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Note de commande (optionnel)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Instructions de livraison ou personnalisation..."
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          {crossSells.length > 0 && (
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-blue-300 uppercase">
                  <Sparkles className="h-4 w-4 text-[#3B82F6]" /> Ajouter un accessoire
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                  +0 DA de frais de livraison supplémentaires
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {crossSells.slice(0, 4).map((cs) => {
                  const price = cs.salePrice ?? cs.basePrice
                  return (
                    <div
                      key={cs.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111114] p-2.5"
                    >
                      <div className="min-w-0">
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
                        <Plus className="h-3 w-3" /> Ajouter
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-28 space-y-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
            <h2 className="text-base font-extrabold text-white">
              2. Récapitulatif ({items.length})
            </h2>
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.key ?? item.productId}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#09090B] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white">
                      {item.quantity}× {item.name}
                    </p>
                    {item.packLabel && <p className="text-[#3B82F6]">{item.packLabel}</p>}
                    {item.selectedVariants && (
                      <p className="text-zinc-400">
                        {Object.entries(item.selectedVariants)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-bold text-white">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Code promo"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3 pl-9 text-xs font-semibold text-white uppercase focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                disabled={promoLoading}
                className="rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-white hover:bg-white/10"
              >
                {promoLoading ? '...' : 'Appliquer'}
              </button>
            </div>
            {promoError && <p className="text-xs text-[#EF4444]">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs font-semibold text-emerald-400">
                Code {appliedPromo.code} appliqué (−{formatCurrency(appliedPromo.discountAmount)})
              </p>
            )}

            <div className="space-y-2 border-t border-white/10 pt-3 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total</span>
                <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Livraison ({selectedWilaya?.nameFr})</span>
                <span className="font-semibold text-white">
                  {isFreeShipping ? 'Gratuite (0 DA)' : formatCurrency(shippingFee)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Remise</span>
                  <span>−{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-black text-white">
                <span>Total à payer (COD)</span>
                <span className="text-[#3B82F6]">{formatCurrency(finalTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 hover:bg-blue-500 disabled:opacity-50"
            >
              <Truck className="h-4 w-4" />
              {loading
                ? 'Confirmation...'
                : `Confirmer la commande · ${formatCurrency(finalTotal)}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
