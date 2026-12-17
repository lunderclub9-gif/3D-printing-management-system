'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ShoppingCart,
  Check,
  Truck,
  ShieldCheck,
  Tag,
  Phone,
  MapPin,
  Sparkles,
  Film,
  ArrowRight,
  PackageCheck,
} from 'lucide-react'
import { FaInstagram, FaWhatsapp } from 'react-icons/fa'
import type { PublicProductDetail, PublicWilaya } from '@/lib/data/storefront'
import { useCartStore } from '@/stores/cart.store'
import { useSiteSettings } from '@/app/providers'
import { formatCurrency } from '@/lib/utils/format'
import { normalizeAlgerianPhone } from '@/lib/validations/cod'

interface Props {
  product: PublicProductDetail
  wilayas: PublicWilaya[]
}

export default function ProductDetailClient({ product, wilayas }: Props) {
  const addItem = useCartStore((s) => s.addItem)
  const settings = useSiteSettings()

  // Build media slides (photos + optional video)
  const mediaItems = useMemo(() => {
    const items: Array<{ type: 'image' | 'video'; url: string; alt: string }> = product.images.map(
      (img) => ({
        type: 'image',
        url: img.url,
        alt: img.altText ?? product.name,
      })
    )
    if (product.videoUrl) {
      items.push({ type: 'video', url: product.videoUrl, alt: `${product.name} vidéo` })
    }
    return items
  }, [product])

  const [activeMediaUrl, setActiveMediaUrl] = useState<string | null>(mediaItems[0]?.url ?? null)
  const [activeMediaType, setActiveMediaType] = useState<'image' | 'video'>(
    mediaItems[0]?.type ?? 'image'
  )

  // Default variant selections (first option of each group)
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const group of product.variantGroups) {
      if (group.options.length > 0) {
        init[group.name] = group.options[0].label
      }
    }
    return init
  })

  const [selectedPackId, setSelectedPackId] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [addedFeedback, setAddedFeedback] = useState(false)

  // Cross-sell optional add-on inside Express COD checkout
  const [selectedCrossSellIds, setSelectedCrossSellIds] = useState<string[]>([])

  // Express COD 1-step form state
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [wilayaCode, setWilayaCode] = useState<number>(
    wilayas.find((w) => w.code === 16)?.code ?? wilayas[0]?.code ?? 16
  )
  const [commune, setCommune] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [deliveryType, setDeliveryType] = useState<'STOP_DESK' | 'HOME'>('STOP_DESK')
  const [notes, setNotes] = useState('')

  // Promo code state
  const [promoInput, setPromoInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string
    discountAmount: number
  } | null>(null)
  const [promoError, setPromoError] = useState('')
  const [promoLoading, setPromoLoading] = useState(false)

  // Order submission state
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [orderConfirmation, setOrderConfirmation] = useState<{
    orderNumber: string
    total: number
  } | null>(null)

  const baseUnitPrice = product.salePrice ?? product.basePrice
  const hasBaseDiscount = !!product.salePrice && product.salePrice < product.basePrice
  const isOutOfStock = product.stockStatus === 'OUT_OF_STOCK'

  const variantDelta = useMemo(() => {
    let delta = 0
    for (const group of product.variantGroups) {
      const chosenLabel = selectedVariants[group.name]
      const opt = group.options.find((o) => o.label === chosenLabel)
      if (opt) delta += opt.priceDelta
    }
    return delta
  }, [product.variantGroups, selectedVariants])

  const selectedPack = useMemo(
    () => product.packs.find((pk) => pk.id === selectedPackId) ?? null,
    [product.packs, selectedPackId]
  )

  const unitEffectivePrice = Math.max(0, baseUnitPrice + variantDelta)

  const mainProductSubtotal = selectedPack
    ? Math.max(0, (selectedPack.packPrice + variantDelta * selectedPack.quantity) * quantity)
    : unitEffectivePrice * quantity

  const crossSellSubtotal = useMemo(
    () =>
      selectedCrossSellIds.reduce((sum, id) => {
        const cs = product.crossSells.find((c) => c.id === id)
        if (!cs) return sum
        return sum + (cs.salePrice ?? cs.basePrice)
      }, 0),
    [selectedCrossSellIds, product.crossSells]
  )

  const subtotal = mainProductSubtotal + crossSellSubtotal

  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.code === wilayaCode) ?? wilayas[0],
    [wilayas, wilayaCode]
  )

  const rawShippingFee = selectedWilaya
    ? deliveryType === 'STOP_DESK'
      ? selectedWilaya.stopDeskFee
      : selectedWilaya.homeDeliveryFee
    : 0

  const isFreeShipping =
    selectedWilaya?.freeShippingThreshold != null &&
    subtotal >= selectedWilaya.freeShippingThreshold
  const shippingFee = isFreeShipping ? 0 : rawShippingFee
  const discount = appliedPromo?.discountAmount ?? 0
  const finalTotal = Math.max(0, subtotal + shippingFee - discount)

  const handleVariantSelect = (
    groupName: string,
    optionLabel: string,
    optionImageUrl: string | null
  ) => {
    setSelectedVariants((prev) => ({ ...prev, [groupName]: optionLabel }))
    if (optionImageUrl) {
      setActiveMediaType('image')
      setActiveMediaUrl(optionImageUrl)
    }
  }

  const handleAddToCart = () => {
    if (isOutOfStock) return
    const itemPrice = selectedPack
      ? Math.max(0, selectedPack.packPrice + variantDelta * selectedPack.quantity)
      : unitEffectivePrice

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: itemPrice,
      imageUrl: activeMediaType === 'image' ? activeMediaUrl : product.imageUrl,
      quantity,
      packId: selectedPack?.id ?? null,
      packLabel: selectedPack ? `${selectedPack.label} (${selectedPack.quantity} pcs)` : null,
      selectedVariants: Object.keys(selectedVariants).length > 0 ? selectedVariants : undefined,
    })
    setAddedFeedback(true)
    setTimeout(() => setAddedFeedback(false), 1800)
  }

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
      setPromoError('Impossible de vérifier le code promo')
    } finally {
      setPromoLoading(false)
    }
  }

  const handleExpressOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')

    const normalizedPhone = normalizeAlgerianPhone(customerPhone)
    if (!/^0[567]\d{8}$/.test(normalizedPhone)) {
      setSubmitError('Numéro invalide : entrez 10 chiffres commençant par 05, 06 ou 07.')
      return
    }
    if (!commune.trim()) {
      setSubmitError('Veuillez choisir ou saisir votre commune.')
      return
    }

    setSubmitting(true)
    try {
      const itemsPayload = [
        {
          productId: product.id,
          quantity,
          packId: selectedPack?.id ?? null,
          selectedVariants,
        },
        ...selectedCrossSellIds.map((csId) => ({
          productId: csId,
          quantity: 1,
        })),
      ]

      const res = await fetch('/api/orders/cod', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone: normalizedPhone,
          wilayaCode,
          commune: commune.trim(),
          addressLine: addressLine.trim(),
          deliveryType,
          promoCode: appliedPromo?.code ?? null,
          notes: notes.trim() || null,
          items: itemsPayload,
        }),
      })

      const json = await res.json()
      if (!res.ok) {
        setSubmitError(json.error || 'Erreur lors de la validation de la commande.')
        return
      }

      setOrderConfirmation({
        orderNumber: json.data.orderNumber,
        total: json.data.total,
      })
    } catch {
      setSubmitError('Erreur réseau. Veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  const whatsappText = useMemo(() => {
    const varsText = Object.entries(selectedVariants)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ')
    const packText = selectedPack
      ? ` | Pack: ${selectedPack.label} (${selectedPack.quantity} pcs)`
      : ''
    return `Salam Lunder's 3D Studio, je veux commander :\n- Produit : ${product.name}${varsText ? ` (${varsText})` : ''}${packText}\n- Quantité : ${quantity}\n- Prix estimé : ${formatCurrency(mainProductSubtotal)}`
  }, [product.name, selectedVariants, selectedPack, quantity, mainProductSubtotal])

  const cleanWa = (settings.whatsappNumber || '213791542762').replace(/[^\d]/g, '')
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(whatsappText)}`

  return (
    <div className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <Link href="/" className="hover:text-white">
          Accueil
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-white">
          Boutique
        </Link>
        <span>/</span>
        <Link href={`/products?category=${product.category.slug}`} className="hover:text-white">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="font-medium text-zinc-200">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* ── LEFT: GALLERY (PHOTOS + VIDEO) ───────────────────────── */}
        <div className="min-w-0 lg:col-span-6">
          <div className="space-y-4 lg:sticky lg:top-28">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-[#111114]">
              {activeMediaType === 'video' && activeMediaUrl ? (
                <video
                  src={activeMediaUrl}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full bg-black object-contain"
                />
              ) : activeMediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMediaUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-bold tracking-widest text-zinc-600 uppercase">
                  LUNDER&apos;S 3D STUDIO
                </div>
              )}

              {/* Badges overlay */}
              <div className="pointer-events-none absolute top-4 left-4 flex gap-2">
                {hasBaseDiscount && (
                  <span className="rounded-full bg-[#EF4444] px-3 py-1 text-xs font-bold text-white shadow">
                    -{Math.round(((product.basePrice - baseUnitPrice) / product.basePrice) * 100)}%
                  </span>
                )}
                {product.isBestSeller && (
                  <span className="rounded-full bg-[#3B82F6] px-3 py-1 text-xs font-semibold text-white shadow">
                    Best-seller
                  </span>
                )}
              </div>
            </div>

            {mediaItems.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {mediaItems.map((m, idx) => {
                  const active = m.url === activeMediaUrl && m.type === activeMediaType
                  return (
                    <button
                      key={`${m.url}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveMediaType(m.type)
                        setActiveMediaUrl(m.url)
                      }}
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        active ? 'border-[#3B82F6]' : 'border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {m.type === 'video' ? (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-900 text-[#3B82F6]">
                          <Film className="h-6 w-6" />
                          <span className="mt-1 text-[10px] font-bold">VIDÉO</span>
                        </div>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.url} alt={m.alt} className="h-full w-full object-cover" />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: DETAILS + VARIANTS + PACKS + EXPRESS COD FORM ─── */}
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold tracking-widest text-[#3B82F6] uppercase">
                {product.category.name}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isOutOfStock
                    ? 'bg-red-500/15 text-red-400'
                    : product.stockStatus === 'LOW_STOCK'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-400'
                }`}
              >
                {isOutOfStock
                  ? 'Rupture de stock'
                  : product.stockStatus === 'LOW_STOCK'
                    ? 'Stock limité'
                    : 'En stock'}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-black text-white">
                {formatCurrency(
                  selectedPack
                    ? selectedPack.packPrice + variantDelta * selectedPack.quantity
                    : unitEffectivePrice
                )}
              </span>
              {!selectedPack && hasBaseDiscount && (
                <span className="text-lg text-zinc-500 line-through">
                  {formatCurrency(product.basePrice + variantDelta)}
                </span>
              )}
              {selectedPack && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-400">
                  {selectedPack.label} · {selectedPack.quantity} unités
                </span>
              )}
            </div>

            {product.description && (
              <p className="mt-4 text-sm leading-relaxed text-zinc-400">{product.description}</p>
            )}
          </div>

          {/* ── VARIANTES DYNAMIQUES ───────────────────────────────── */}
          {product.variantGroups.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
              {product.variantGroups.map((group) => {
                const chosen = selectedVariants[group.name]
                const isColorGroup =
                  group.type === 'COLOR' || group.options.some((o) => !!o.colorHex)
                return (
                  <div key={group.id}>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-bold tracking-wider text-zinc-300 uppercase">
                        {group.name}
                      </span>
                      {chosen && <span className="font-semibold text-[#3B82F6]">{chosen}</span>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((opt) => {
                        const isSelected = chosen === opt.label
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleVariantSelect(group.name, opt.label, opt.imageUrl)}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              isSelected
                                ? 'border-[#3B82F6] bg-blue-500/15 text-white'
                                : 'border-white/10 bg-[#09090B] text-zinc-300 hover:border-white/25'
                            }`}
                          >
                            {isColorGroup && opt.colorHex && (
                              <span
                                className="h-4 w-4 rounded-full border border-white/25"
                                style={{ backgroundColor: opt.colorHex }}
                              />
                            )}
                            <span>{opt.label}</span>
                            {opt.priceDelta !== 0 && (
                              <span className="text-[11px] text-blue-300">
                                {opt.priceDelta > 0
                                  ? `+${opt.priceDelta} DA`
                                  : `${opt.priceDelta} DA`}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* ── PACKS DÉGRESSIFS ───────────────────────────────────── */}
          {product.packs.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
              <p className="text-xs font-bold tracking-wider text-zinc-300 uppercase">
                Offres Packs Dégressifs
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedPackId(null)}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                    selectedPackId === null
                      ? 'border-[#3B82F6] bg-blue-500/15'
                      : 'border-white/10 bg-[#09090B] hover:border-white/25'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-white">À l&apos;unité (x1)</p>
                    <p className="text-[11px] text-zinc-400">Prix standard</p>
                  </div>
                  <span className="text-sm font-extrabold text-white">
                    {formatCurrency(unitEffectivePrice)}
                  </span>
                </button>

                {product.packs.map((pk) => {
                  const standardTotal = unitEffectivePrice * pk.quantity
                  const packTotal = pk.packPrice + variantDelta * pk.quantity
                  const savings = Math.max(0, standardTotal - packTotal)
                  const active = selectedPackId === pk.id
                  return (
                    <button
                      key={pk.id}
                      type="button"
                      onClick={() => {
                        setSelectedPackId(pk.id)
                        setQuantity(1)
                      }}
                      className={`relative flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-[#3B82F6] bg-blue-500/15'
                          : 'border-white/10 bg-[#09090B] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-bold text-white">{pk.label}</p>
                          {pk.badge && (
                            <span className="rounded bg-[#EF4444] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {pk.badge}
                            </span>
                          )}
                        </div>
                        {savings > 0 && (
                          <p className="mt-0.5 text-[11px] font-semibold text-emerald-400">
                            Économisez {formatCurrency(savings)}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-sm font-extrabold whitespace-nowrap text-white">
                        {formatCurrency(packTotal)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* ── QUANTITY + ADD TO CART + WHATSAPP/INSTAGRAM ────────── */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-white/15 bg-[#111114]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold text-zinc-300 hover:text-white"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold text-white">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3.5 py-2.5 text-sm font-bold text-zinc-300 hover:text-white"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#111114] px-5 py-3 text-sm font-bold text-white transition hover:border-[#3B82F6] hover:bg-blue-500/10 disabled:opacity-50"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" /> Ajouté au panier
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 text-[#3B82F6]" />
                  {isOutOfStock ? 'Rupture de stock' : 'Ajouter au panier'}
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <FaWhatsapp className="h-4 w-4" /> Commander via WhatsApp
            </a>
            <a
              href={settings.instagramUrl || 'https://instagram.com'}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-pink-500/30 bg-pink-500/10 px-4 py-2.5 text-xs font-bold text-pink-300 transition hover:bg-pink-500/20"
            >
              <FaInstagram className="h-4 w-4" /> Commander via Instagram
            </a>
          </div>

          {/* ── FORMULAIRE COMMANDE EXPRESS 1 ÉTAPE (COD ALGÉRIE) ─── */}
          <div className="rounded-3xl border border-blue-500/30 bg-[#111114] p-5 shadow-xl shadow-blue-500/5 sm:p-6">
            {orderConfirmation ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                  <PackageCheck className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-black text-white">Commande confirmée !</h2>
                <p className="text-sm text-zinc-400">
                  Code commande :{' '}
                  <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 font-mono text-base font-bold text-[#3B82F6]">
                    {orderConfirmation.orderNumber}
                  </span>
                </p>
                <p className="text-sm text-zinc-300">
                  Montant à payer à la livraison :{' '}
                  <strong className="text-white">{formatCurrency(orderConfirmation.total)}</strong>
                </p>
                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
                  <Link
                    href={`/suivre?q=${encodeURIComponent(orderConfirmation.orderNumber)}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500"
                  >
                    Suivre ma commande <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOrderConfirmation(null)}
                    className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5"
                  >
                    Nouvelle commande
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleExpressOrder} className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      Commande Express 1 étape (COD)
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Sans carte bancaire · Paiement à la réception
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-bold text-[#3B82F6]">
                    58 Wilayas
                  </span>
                </div>

                {submitError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
                    {submitError}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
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
                      className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Téléphone (05 / 06 / 07) *
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0550 12 34 56"
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3.5 pl-9 text-sm text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Wilaya (58) *
                    </label>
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
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Commune *
                    </label>
                    <input
                      type="text"
                      required
                      list={`communes-${wilayaCode}`}
                      value={commune}
                      onChange={(e) => setCommune(e.target.value)}
                      placeholder="Choisir ou saisir votre commune"
                      className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
                    />
                    <datalist id={`communes-${wilayaCode}`}>
                      {(selectedWilaya?.communes ?? []).map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Delivery mode */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('STOP_DESK')}
                    className={`rounded-xl border p-3 text-left transition ${
                      deliveryType === 'STOP_DESK'
                        ? 'border-[#3B82F6] bg-blue-500/15'
                        : 'border-white/10 bg-[#09090B] hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">Stop Desk (Bureau)</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#3B82F6]">
                      {selectedWilaya ? formatCurrency(selectedWilaya.stopDeskFee) : '—'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('HOME')}
                    className={`rounded-xl border p-3 text-left transition ${
                      deliveryType === 'HOME'
                        ? 'border-[#3B82F6] bg-blue-500/15'
                        : 'border-white/10 bg-[#09090B] hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">À domicile</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#3B82F6]">
                      {selectedWilaya ? formatCurrency(selectedWilaya.homeDeliveryFee) : '—'}
                    </p>
                  </button>
                </div>

                {deliveryType === 'HOME' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Adresse précise (Quartier / Rue)
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="Ex: Cité 500 logements, Bâtiment B..."
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3.5 pl-9 text-sm text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Cross-sell inline */}
                {product.crossSells.length > 0 && (
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-blue-300">
                        <Sparkles className="h-3.5 w-3.5" /> Ajoutez sans frais supplémentaires
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        +0 DA de livraison
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {product.crossSells.map((cs) => {
                        const checked = selectedCrossSellIds.includes(cs.id)
                        const csPrice = cs.salePrice ?? cs.basePrice
                        return (
                          <label
                            key={cs.id}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedCrossSellIds((prev) =>
                                    e.target.checked
                                      ? [...prev, cs.id]
                                      : prev.filter((x) => x !== cs.id)
                                  )
                                }
                                className="h-4 w-4 accent-[#3B82F6]"
                              />
                              <span className="font-medium text-white">{cs.name}</span>
                            </div>
                            <span className="font-bold text-[#3B82F6]">
                              +{formatCurrency(csPrice)}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Promo code */}
                <div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Code promo (ex: LUNDER10)"
                        className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3 pl-9 text-xs font-semibold text-white uppercase placeholder:text-zinc-600 placeholder:normal-case focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={promoLoading}
                      onClick={handleApplyPromo}
                      className="rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-white transition hover:bg-white/10"
                    >
                      {promoLoading ? '...' : 'Appliquer'}
                    </button>
                  </div>
                  {promoError && <p className="mt-1 text-xs text-[#EF4444]">{promoError}</p>}
                  {appliedPromo && (
                    <p className="mt-1 text-xs font-semibold text-emerald-400">
                      Code {appliedPromo.code} appliqué : −
                      {formatCurrency(appliedPromo.discountAmount)}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Remarque optionnelle (ex: prénom à graver, couleur spéciale)..."
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-xs text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                {/* Price summary */}
                <div className="space-y-1.5 rounded-2xl border border-white/[0.08] bg-[#09090B] p-4 text-sm">
                  <div className="flex justify-between text-zinc-400">
                    <span>Sous-total produits</span>
                    <span className="font-semibold text-zinc-200">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>
                      Livraison ({selectedWilaya?.nameFr} ·{' '}
                      {deliveryType === 'STOP_DESK' ? 'Stop Desk' : 'Domicile'})
                    </span>
                    <span className="font-semibold text-zinc-200">
                      {isFreeShipping ? 'Gratuite (0 DA)' : formatCurrency(shippingFee)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Remise ({appliedPromo?.code})</span>
                      <span className="font-semibold">−{formatCurrency(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-2.5 text-base font-black text-white">
                    <span>Total à payer (COD)</span>
                    <span className="text-[#3B82F6]">{formatCurrency(finalTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || isOutOfStock}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Truck className="h-4 w-4" />
                  {submitting
                    ? 'Validation en cours...'
                    : `Commander maintenant · ${formatCurrency(finalTotal)}`}
                </button>

                <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Paiement à la livraison
                  </span>
                  <span>·</span>
                  <span>Expédition 24–48h</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
