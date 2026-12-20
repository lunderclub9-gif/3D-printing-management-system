'use client'

import { useEffect, useState } from 'react'
import { Printer, Plus, Trash2, RotateCcw, FileText, Box, Calculator } from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'
import { ALGERIA_WILAYAS } from '@/lib/data/algeria-wilayas'
import {
  type DeliverySlipDraft,
  type DeliverySlipFormat,
  type DeliverySlipPaymentStatus,
  type OrderSourceRecord,
  type QuoteSourceRecord,
  createEmptyDeliverySlipDraft,
  orderToDeliverySlip,
  quoteToDeliverySlip,
} from './delivery-slip'

interface DeliverySlipsTabProps {
  initialDraft?: DeliverySlipDraft | null
}

export default function DeliverySlipsTab({ initialDraft }: DeliverySlipsTabProps) {
  const [draft, setDraft] = useState<DeliverySlipDraft>(
    () => initialDraft ?? createEmptyDeliverySlipDraft()
  )
  const [format, setFormat] = useState<DeliverySlipFormat>('thermal')
  const [orders, setOrders] = useState<OrderSourceRecord[]>([])
  const [quotes, setQuotes] = useState<QuoteSourceRecord[]>([])
  const [loadingSources, setLoadingSources] = useState(true)
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [selectedQuoteId, setSelectedQuoteId] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      fetch('/api/admin/orders/v2')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/admin/quotes')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([ordersJson, quotesJson]) => {
        if (!active) return
        if (Array.isArray(ordersJson?.data)) setOrders(ordersJson.data)
        if (Array.isArray(quotesJson?.data)) setQuotes(quotesJson.data)
      })
      .finally(() => {
        if (active) setLoadingSources(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updateField = <K extends keyof DeliverySlipDraft>(key: K, value: DeliverySlipDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const updateNumericField = (key: 'subtotal' | 'shippingFee' | 'discount', rawValue: string) => {
    const val = Math.max(0, Number(rawValue) || 0)
    setDraft((prev) => {
      const next = { ...prev, [key]: val }
      next.total = Math.max(0, next.subtotal + next.shippingFee - next.discount)
      return next
    })
  }

  const updateItem = (
    idx: number,
    patch: Partial<{ name: string; variant: string; quantity: number }>
  ) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }))
  }

  const addItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `item-${Date.now()}-${prev.items.length}`, name: '', variant: '', quantity: 1 },
      ],
    }))
  }

  const removeItem = (idx: number) => {
    setDraft((prev) => {
      const filtered = prev.items.filter((_, i) => i !== idx)
      return {
        ...prev,
        items: filtered.length
          ? filtered
          : [{ id: `item-${Date.now()}`, name: '', variant: '', quantity: 1 }],
      }
    })
  }

  const handleImportOrder = (orderId: string) => {
    setSelectedOrderId(orderId)
    setSelectedQuoteId('')
    const found = orders.find((o) => o.id === orderId)
    if (found) setDraft(orderToDeliverySlip(found))
  }

  const handleImportQuote = (quoteId: string) => {
    setSelectedQuoteId(quoteId)
    setSelectedOrderId('')
    const found = quotes.find((q) => q.id === quoteId)
    if (found) setDraft(quoteToDeliverySlip(found))
  }

  const handleReset = () => {
    setSelectedOrderId('')
    setSelectedQuoteId('')
    setDraft(createEmptyDeliverySlipDraft())
  }

  const totalItemsCount = draft.items.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0)
  const isThermal = format === 'thermal'
  const isPaid = draft.paymentStatus === 'PAID'
  const destinationLine = [draft.wilayaName, draft.commune].filter(Boolean).join(' · ')

  return (
    <div className="space-y-5 print:space-y-0">
      {/* Dynamic @page dimensions for Thermal 100x150mm vs A4 */}
      <style>{`
        @media print {
          @page {
            size: ${isThermal ? '100mm 150mm' : 'A4 portrait'};
            margin: ${isThermal ? '3mm' : '10mm'};
          }
        }
      `}</style>

      {/* Top toolbar (hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111114] p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#3B82F6]" />
            <select
              value={selectedOrderId}
              onChange={(e) => handleImportOrder(e.target.value)}
              disabled={loadingSources}
              className="h-10 max-w-[230px] rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-white focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="">
                {loadingSources ? 'Chargement commandes...' : 'Importer commande COD...'}
              </option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} · {o.customerName} ({formatCurrency(o.total)})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Box className="h-4 w-4 text-[#EF4444]" />
            <select
              value={selectedQuoteId}
              onChange={(e) => handleImportQuote(e.target.value)}
              disabled={loadingSources}
              className="h-10 max-w-[230px] rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-white focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="">
                {loadingSources ? 'Chargement devis...' : 'Importer devis Sur Mesure...'}
              </option>
              {quotes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.quoteCode} · {q.customerName} ({q.fileName})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-zinc-300 hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Bon vierge
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Format switcher */}
          <div
            className="inline-flex rounded-xl border border-white/10 bg-[#09090B] p-1"
            role="group"
            aria-label="Format d'impression"
          >
            <button
              type="button"
              onClick={() => setFormat('thermal')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                isThermal ? 'bg-[#3B82F6] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Thermique 100×150 mm
            </button>
            <button
              type="button"
              onClick={() => setFormat('a4')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                !isThermal ? 'bg-[#3B82F6] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              A4 classique
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EF4444] px-4 text-xs font-extrabold text-white shadow-sm shadow-red-500/25 transition hover:bg-red-500"
          >
            <Printer className="h-4 w-4" /> Imprimer le bon
          </button>
        </div>
      </div>

      {/* Editor + Live Print Preview */}
      <div className="grid items-start gap-6 xl:grid-cols-12 print:block">
        {/* Left: Editable Dark Studio Form (hidden on print) */}
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-5 xl:col-span-5 print:hidden">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="text-sm font-extrabold text-white">Détails du bon de livraison</h2>
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-bold text-[#3B82F6]">
              Édition libre
            </span>
          </div>

          {/* Order ref, Date, Delivery mode, Tracking */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                N° de commande
              </label>
              <input
                type="text"
                value={draft.orderNumber}
                onChange={(e) => updateField('orderNumber', e.target.value)}
                placeholder="Ex: LND-AB12C"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 font-mono text-xs font-bold text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Date</label>
              <input
                type="text"
                value={draft.orderDate}
                onChange={(e) => updateField('orderDate', e.target.value)}
                placeholder="JJ/MM/AAAA HH:MM"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Mode de livraison
              </label>
              <select
                value={draft.deliveryType}
                onChange={(e) =>
                  updateField('deliveryType', e.target.value === 'STOP_DESK' ? 'STOP_DESK' : 'HOME')
                }
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="HOME">À domicile</option>
                <option value="STOP_DESK">Stop Desk (Bureau)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                N° Suivi (optionnel)
              </label>
              <input
                type="text"
                value={draft.trackingNumber}
                onChange={(e) => updateField('trackingNumber', e.target.value)}
                placeholder="Ex: YAL-123456"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          {/* Customer & Address */}
          <div className="space-y-3 border-t border-white/[0.08] pt-3">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Destinataire
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Nom du client
                </label>
                <input
                  type="text"
                  value={draft.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="Nom & Prénom"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Téléphone</label>
                <input
                  type="tel"
                  value={draft.customerPhone}
                  onChange={(e) => updateField('customerPhone', e.target.value)}
                  placeholder="0550 12 34 56"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Wilaya</label>
                <input
                  type="text"
                  list="slip-wilayas-list"
                  value={draft.wilayaName}
                  onChange={(e) => updateField('wilayaName', e.target.value)}
                  placeholder="Ex: 16 - Alger"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
                <datalist id="slip-wilayas-list">
                  {ALGERIA_WILAYAS.map((w) => (
                    <option
                      key={w.code}
                      value={`${String(w.code).padStart(2, '0')} - ${w.nameFr}`}
                    />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Commune</label>
                <input
                  type="text"
                  value={draft.commune}
                  onChange={(e) => updateField('commune', e.target.value)}
                  placeholder="Commune / Daïra"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Adresse de livraison
              </label>
              <input
                type="text"
                value={draft.addressLine}
                onChange={(e) => updateField('addressLine', e.target.value)}
                placeholder="Rue, cité, bâtiment ou bureau Stop Desk..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-2.5 border-t border-white/[0.08] pt-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Articles ({totalItemsCount})
              </p>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] font-bold text-[#3B82F6] hover:bg-blue-500/20"
              >
                <Plus className="h-3 w-3" /> Ajouter
              </button>
            </div>
            <div className="space-y-2">
              {draft.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 rounded-xl border border-white/[0.06] bg-[#09090B] p-2.5"
                >
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateItem(idx, { name: e.target.value })}
                    placeholder="Nom de l'article"
                    className="col-span-12 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none sm:col-span-5"
                  />
                  <input
                    type="text"
                    value={item.variant}
                    onChange={(e) => updateItem(idx, { variant: e.target.value })}
                    placeholder="Variante / couleur / taille"
                    className="col-span-8 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none sm:col-span-4"
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="col-span-3 h-9 rounded-lg border border-white/10 bg-[#111114] px-2 text-center text-xs font-bold text-white focus:border-[#3B82F6] focus:outline-none sm:col-span-2"
                    aria-label="Quantité"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="col-span-1 flex h-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-red-500/15 hover:text-[#EF4444]"
                    aria-label="Supprimer l'article"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Amounts & Payment Status */}
          <div className="space-y-3 border-t border-white/[0.08] pt-3">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Montant & Paiement
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'COD', label: 'À payer à la livraison (COD)' },
                  { value: 'PAID', label: 'Déjà payé' },
                ] as Array<{ value: DeliverySlipPaymentStatus; label: string }>
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField('paymentStatus', opt.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    draft.paymentStatus === opt.value
                      ? opt.value === 'COD'
                        ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                        : 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-white/10 bg-[#09090B] text-zinc-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Sous-total (DA)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.subtotal}
                  onChange={(e) => updateNumericField('subtotal', e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Livraison (DA)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.shippingFee}
                  onChange={(e) => updateNumericField('shippingFee', e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Remise (DA)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.discount}
                  onChange={(e) => updateNumericField('discount', e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-white">Total final (DA)</label>
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'total',
                      Math.max(0, draft.subtotal + draft.shippingFee - draft.discount)
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3B82F6] hover:underline"
                >
                  <Calculator className="h-3 w-3" /> Recalculer
                </button>
              </div>
              <input
                type="number"
                min={0}
                value={draft.total}
                onChange={(e) => updateField('total', Math.max(0, Number(e.target.value) || 0))}
                className="h-11 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 text-base font-black text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Remarque</label>
              <textarea
                rows={2}
                value={draft.note}
                onChange={(e) => updateField('note', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#09090B] p-2.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: High-Contrast Black & White Printable Slip */}
        <div className="xl:col-span-7 print:col-span-12">
          <div className="mb-2.5 flex items-center justify-between px-1 print:hidden">
            <p className="text-xs font-semibold text-zinc-400">
              Aperçu haute lisibilité ({isThermal ? 'Étiquette 100 × 150 mm' : 'Page A4'})
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs font-bold text-[#3B82F6] hover:underline"
            >
              Lancer l&apos;impression →
            </button>
          </div>

          <div className="flex justify-center rounded-2xl border border-white/[0.08] bg-zinc-900/70 p-4 sm:p-6 print:block print:border-0 print:bg-white print:p-0">
            <article
              id="printable-delivery-slip"
              className={
                isThermal
                  ? 'flex min-h-[144mm] w-full max-w-[100mm] flex-col justify-between border-2 border-black bg-white p-3 text-black shadow-xl print:min-h-[142mm] print:max-w-none print:shadow-none'
                  : 'flex min-h-[260mm] w-full max-w-[210mm] flex-col justify-between border-2 border-black bg-white p-6 text-black shadow-xl print:min-h-0 print:max-w-none print:border print:p-5 print:shadow-none'
              }
            >
              <div className={isThermal ? 'space-y-2' : 'space-y-4'}>
                {/* Header: Brand + Delivery Mode */}
                <header
                  className={`flex items-start justify-between gap-2 border-b-2 border-black ${
                    isThermal ? 'pb-2' : 'pb-3'
                  }`}
                >
                  <div>
                    <p
                      className={`font-black tracking-tight uppercase ${
                        isThermal ? 'text-sm leading-none' : 'text-xl leading-none'
                      }`}
                    >
                      LUNDER 3D PRINTINGS
                    </p>
                    <p
                      className={
                        isThermal ? 'mt-1 text-[9px] font-semibold' : 'mt-1 text-xs font-semibold'
                      }
                    >
                      lunder3d.duckdns.org · @lunder.3d_printings
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block border-2 border-black bg-black font-black tracking-wider text-white uppercase ${
                        isThermal ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'
                      }`}
                    >
                      {draft.deliveryType === 'STOP_DESK' ? 'STOP DESK' : 'À DOMICILE'}
                    </span>
                    <p className={`mt-1 font-bold ${isThermal ? 'text-[9px]' : 'text-[11px]'}`}>
                      BON DE LIVRAISON
                    </p>
                  </div>
                </header>

                {/* Order number + Date + Tracking */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border border-black bg-white ${
                    isThermal ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-2 text-xs'
                  }`}
                >
                  <div>
                    <span className="font-semibold uppercase">Commande : </span>
                    <span className="font-mono font-black">{draft.orderNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold uppercase">Date : </span>
                    <span className="font-bold">{draft.orderDate || '—'}</span>
                  </div>
                  {draft.trackingNumber && (
                    <div className="w-full border-t border-black/30 pt-1">
                      <span className="font-semibold uppercase">Suivi : </span>
                      <span className="font-mono font-black">{draft.trackingNumber}</span>
                    </div>
                  )}
                </div>

                {/* Recipient (Destinataire) */}
                <section
                  className={`border-2 border-black ${isThermal ? 'p-2' : 'grid gap-4 p-3.5 sm:grid-cols-2'}`}
                >
                  {!isThermal && (
                    <div className="border-b border-black/30 pb-3 sm:border-r sm:border-b-0 sm:pr-4 sm:pb-0">
                      <p className="text-[10px] font-black tracking-wider uppercase">Expéditeur</p>
                      <p className="mt-1 text-sm font-black">LUNDER 3D PRINTINGS</p>
                      <p className="text-xs">Web : lunder3d.duckdns.org</p>
                      <p className="text-xs">Instagram : @lunder.3d_printings</p>
                      <p className="mt-1 text-xs font-semibold">
                        Impression 3D · Algérie (58 Wilayas)
                      </p>
                    </div>
                  )}

                  <div>
                    <p
                      className={`font-black tracking-wider uppercase ${
                        isThermal ? 'text-[9px]' : 'text-[10px]'
                      }`}
                    >
                      Destinataire
                    </p>
                    <p
                      className={`mt-0.5 font-black uppercase ${
                        isThermal ? 'text-xs leading-tight' : 'text-base leading-tight'
                      }`}
                    >
                      {draft.customerName || 'Client à compléter'}
                    </p>
                    <p
                      className={`mt-0.5 font-mono font-black ${isThermal ? 'text-xs' : 'text-sm'}`}
                    >
                      Tél : {draft.customerPhone || '—'}
                    </p>
                    <p
                      className={`mt-1 font-bold ${
                        isThermal ? 'text-[10px] leading-snug' : 'text-xs leading-snug'
                      }`}
                    >
                      {destinationLine || 'Wilaya / Commune à compléter'}
                    </p>
                    {draft.addressLine && (
                      <p
                        className={`mt-0.5 ${
                          isThermal ? 'text-[10px] leading-snug' : 'text-xs leading-snug'
                        }`}
                      >
                        {draft.addressLine}
                      </p>
                    )}
                  </div>
                </section>

                {/* Items table */}
                <section>
                  <table className="w-full border-collapse border border-black">
                    <thead>
                      <tr className="border-b-2 border-black bg-black/5 text-left uppercase">
                        <th
                          className={
                            isThermal ? 'px-1.5 py-1 text-[9px]' : 'px-2.5 py-1.5 text-[11px]'
                          }
                        >
                          Article(s)
                        </th>
                        <th
                          className={`border-l border-black text-center ${
                            isThermal ? 'w-10 px-1 py-1 text-[9px]' : 'w-16 px-2 py-1.5 text-[11px]'
                          }`}
                        >
                          Qté
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {draft.items.map((item) => (
                        <tr key={item.id} className="border-t border-black align-top">
                          <td className={isThermal ? 'px-1.5 py-1' : 'px-2.5 py-2'}>
                            <p
                              className={`font-bold ${
                                isThermal ? 'text-[10px] leading-tight' : 'text-xs leading-snug'
                              }`}
                            >
                              {item.name || 'Article'}
                            </p>
                            {item.variant && (
                              <p
                                className={
                                  isThermal
                                    ? 'mt-0.5 text-[9px] leading-tight'
                                    : 'mt-0.5 text-[11px] leading-snug'
                                }
                              >
                                {item.variant}
                              </p>
                            )}
                          </td>
                          <td
                            className={`border-l border-black text-center font-black ${
                              isThermal ? 'px-1 py-1 text-[11px]' : 'px-2 py-2 text-sm'
                            }`}
                          >
                            {item.quantity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              {/* Bottom: Prominent TOTAL À PAYER box + Remark */}
              <div className={isThermal ? 'mt-2 space-y-2' : 'mt-5 space-y-3'}>
                {/* Subtotal / Shipping summary if available */}
                {(draft.subtotal > 0 || draft.shippingFee > 0 || draft.discount > 0) && (
                  <div
                    className={`flex flex-wrap justify-between gap-2 border-t border-black/40 pt-1.5 ${
                      isThermal ? 'text-[9px]' : 'text-xs'
                    }`}
                  >
                    <span>Sous-total : {formatCurrency(draft.subtotal)}</span>
                    <span>Livraison : {formatCurrency(draft.shippingFee)}</span>
                    {draft.discount > 0 && <span>Remise : −{formatCurrency(draft.discount)}</span>}
                  </div>
                )}

                {/* Highlighted TOTAL À PAYER box */}
                <div className="border-[3px] border-black">
                  <div
                    className={`flex items-center justify-between bg-black font-black tracking-wider text-white uppercase ${
                      isThermal ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
                    }`}
                  >
                    <span>{isPaid ? 'TOTAL À PAYER · DÉJÀ PAYÉ' : 'TOTAL À PAYER (COD)'}</span>
                    <span>{isPaid ? 'DÉJÀ PAYÉ' : 'PAIEMENT À LA LIVRAISON'}</span>
                  </div>
                  <div
                    className={`flex items-baseline justify-between bg-white ${
                      isThermal ? 'px-2.5 py-2' : 'px-3.5 py-3'
                    }`}
                  >
                    <span
                      className={`font-bold uppercase ${isThermal ? 'text-[10px]' : 'text-xs'}`}
                    >
                      {isPaid ? 'Montant à encaisser :' : 'Montant net à encaisser :'}
                    </span>
                    <span
                      className={`font-mono font-black tracking-tight ${
                        isThermal ? 'text-xl leading-none' : 'text-3xl leading-none'
                      }`}
                    >
                      {isPaid ? '0 DA' : formatCurrency(draft.total)}
                    </span>
                  </div>
                  {isPaid && (
                    <div
                      className={`border-t border-black px-2.5 py-1 text-right font-semibold ${
                        isThermal ? 'text-[9px]' : 'text-xs'
                      }`}
                    >
                      Commande déjà réglée ({formatCurrency(draft.total)})
                    </div>
                  )}
                </div>

                {/* Remark box */}
                {draft.note.trim() && (
                  <div
                    className={`border border-black bg-white ${
                      isThermal
                        ? 'px-2 py-1.5 text-[9px] leading-snug'
                        : 'px-3 py-2 text-xs leading-snug'
                    }`}
                  >
                    <span className="font-black uppercase">Remarque : </span>
                    <span className="font-semibold">{draft.note}</span>
                  </div>
                )}

                {/* Signature strip on A4 */}
                {!isThermal && (
                  <div className="grid grid-cols-2 gap-4 pt-2 text-[11px]">
                    <div className="border border-black p-2.5">
                      <p className="font-bold uppercase">Cachet / Expéditeur</p>
                      <p className="mt-6 text-[10px]">Lunder 3D Printings</p>
                    </div>
                    <div className="border border-black p-2.5">
                      <p className="font-bold uppercase">Signature destinataire à la réception</p>
                      <p className="mt-6 text-[10px]">Colis vérifié et reçu conforme</p>
                    </div>
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}
