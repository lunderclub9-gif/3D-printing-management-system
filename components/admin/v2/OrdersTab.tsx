'use client'

import { useCallback, useEffect, useState } from 'react'
import { Download, Phone, Search, Save, RefreshCw, Printer } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import { formatCurrency, formatDate } from '@/lib/utils/format'
import { ALGERIA_WILAYAS } from '@/lib/data/algeria-wilayas'

export interface AdminOrder {
  id: string
  orderNumber: string
  status: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  wilayaCode: number | null
  wilayaName: string
  commune: string
  addressLine: string
  deliveryType: string
  promoCode: string | null
  trackingNumber: string | null
  notes: string | null
  internalNote: string | null
  subtotal: number
  shippingFee: number
  discount: number
  total: number
  createdAt: string
  items: Array<{
    id: string
    productName: string
    sku: string
    quantity: number
    unitPrice: number
    totalPrice: number
    packLabel: string | null
    selectedVariants: string | null
  }>
}

const ORDER_STATUS_OPTIONS = [
  {
    value: 'PENDING',
    label: 'Nouvelle',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    value: 'CONFIRMED',
    label: 'Confirmée',
    color: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    value: 'PRINTING',
    label: 'En impression',
    color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  {
    value: 'SHIPPED',
    label: 'Expédiée',
    color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  {
    value: 'DELIVERED',
    label: 'Livrée',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  { value: 'CANCELLED', label: 'Annulée', color: 'bg-red-500/15 text-red-300 border-red-500/30' },
  { value: 'RETURNED', label: 'Retour', color: 'bg-red-500/20 text-red-400 border-red-500/40' },
]

function statusLabel(status: string) {
  return ORDER_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status
}

function statusClass(status: string) {
  return (
    ORDER_STATUS_OPTIONS.find((s) => s.value === status)?.color ??
    'bg-zinc-800 text-zinc-300 border-white/10'
  )
}

export default function OrdersTab({
  onPrintOrder,
}: {
  onPrintOrder?: (order: AdminOrder) => void
}) {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<AdminOrder | null>(null)

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [wilayaFilter, setWilayaFilter] = useState('ALL')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [q, setQ] = useState('')

  const [trackingInput, setTrackingInput] = useState('')
  const [internalNoteInput, setInternalNoteInput] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  const selectOrder = (order: AdminOrder) => {
    setSelected(order)
    setTrackingInput(order.trackingNumber ?? '')
    setInternalNoteInput(order.internalNote ?? '')
  }

  const buildParams = useCallback(() => {
    const params = new URLSearchParams()
    if (statusFilter !== 'ALL') params.set('status', statusFilter)
    if (wilayaFilter !== 'ALL') params.set('wilayaCode', wilayaFilter)
    if (fromDate) params.set('from', fromDate)
    if (toDate) params.set('to', toDate)
    if (q.trim()) params.set('q', q.trim())
    return params
  }, [statusFilter, wilayaFilter, fromDate, toDate, q])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    const params = buildParams()
    try {
      const res = await fetch(`/api/admin/orders/v2?${params.toString()}`)
      const json = await res.json()
      if (json?.data) {
        setOrders(json.data)
        const nextSel = selected
          ? (json.data.find((o: AdminOrder) => o.id === selected.id) ?? json.data[0] ?? null)
          : (json.data[0] ?? null)
        setSelected(nextSel)
        if (nextSel) {
          setTrackingInput(nextSel.trackingNumber ?? '')
          setInternalNoteInput(nextSel.internalNote ?? '')
        }
      }
    } finally {
      setLoading(false)
    }
  }, [buildParams, selected])

  useEffect(() => {
    let active = true
    const params = buildParams()
    fetch(`/api/admin/orders/v2?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json?.data) return
        setOrders(json.data)
        setSelected((prev) => {
          const nextSel = prev
            ? (json.data.find((o: AdminOrder) => o.id === prev.id) ?? json.data[0] ?? null)
            : (json.data[0] ?? null)
          if (nextSel) {
            setTrackingInput(nextSel.trackingNumber ?? '')
            setInternalNoteInput(nextSel.internalNote ?? '')
          }
          return nextSel
        })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [buildParams])

  const updateOrder = async (
    orderId: string,
    payload: { status?: string; trackingNumber?: string | null; internalNote?: string | null }
  ) => {
    setSavingId(orderId)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/v2`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        await fetchOrders()
      }
    } finally {
      setSavingId(null)
    }
  }

  const exportParams = new URLSearchParams()
  if (statusFilter !== 'ALL') exportParams.set('status', statusFilter)
  if (wilayaFilter !== 'ALL') exportParams.set('wilayaCode', wilayaFilter)
  if (fromDate) exportParams.set('from', fromDate)
  if (toDate) exportParams.set('to', toDate)
  if (q.trim()) exportParams.set('q', q.trim())

  const buildWhatsAppLink = (order: AdminOrder) => {
    const digits = order.customerPhone.replace(/[^\d]/g, '')
    const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits
    const itemsText = order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')
    const msg = `Salam ${order.customerName}, nous vous contactons de Lunder's 3D Studio pour confirmer votre commande ${order.orderNumber} (${itemsText}) vers ${order.wilayaName} (${order.commune}) — Total COD : ${formatCurrency(order.total)}.`
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="space-y-5">
      {/* Filters & CSV Export */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Code LND-..., nom ou téléphone..."
            className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3 pl-9 text-xs text-white placeholder:text-zinc-500 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-white"
        >
          <option value="ALL">Tous les statuts</option>
          {ORDER_STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={wilayaFilter}
          onChange={(e) => setWilayaFilter(e.target.value)}
          className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-white"
        >
          <option value="ALL">58 Wilayas</option>
          {ALGERIA_WILAYAS.map((w) => (
            <option key={w.code} value={w.code}>
              {String(w.code).padStart(2, '0')} - {w.nameFr}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
        />

        <button
          type="button"
          onClick={fetchOrders}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-semibold text-zinc-200 hover:bg-white/5"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Actualiser
        </button>

        <a
          href={`/api/admin/orders/export?${exportParams.toString()}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#3B82F6] px-4 text-xs font-bold text-white hover:bg-blue-500"
        >
          <Download className="h-3.5 w-3.5" /> Exporter CSV
        </a>
      </div>

      {/* Master-Detail split */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Orders list */}
        <div className="space-y-2.5 lg:col-span-6">
          {loading ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center text-xs text-zinc-400">
              Chargement des commandes...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center text-xs text-zinc-400">
              Aucune commande trouvée pour ces filtres.
            </div>
          ) : (
            orders.map((order) => {
              const active = selected?.id === order.id
              return (
                <div
                  key={order.id}
                  onClick={() => selectOrder(order)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    active
                      ? 'border-[#3B82F6] bg-blue-500/10'
                      : 'border-white/[0.08] bg-[#111114] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-black text-[#3B82F6]">
                        {order.orderNumber}
                      </span>
                      <p className="mt-0.5 text-sm font-bold text-white">{order.customerName}</p>
                      <p className="text-xs text-zinc-400">
                        {order.customerPhone || order.customerEmail} · {order.wilayaName || '—'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusClass(
                          order.status
                        )}`}
                      >
                        {statusLabel(order.status)}
                      </span>
                      <p className="mt-1.5 text-sm font-black text-white">
                        {formatCurrency(order.total)}
                      </p>
                      <p className="text-[11px] text-zinc-500">{formatDate(order.createdAt)}</p>
                      {onPrintOrder && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onPrintOrder(order)
                          }}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] font-bold text-zinc-200 transition hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 hover:text-white"
                        >
                          🖨️ Imprimer bon
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Selected order detail */}
        <div className="lg:col-span-6">
          {!selected ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-10 text-center text-xs text-zinc-500">
              Sélectionnez une commande pour voir le détail et changer le statut.
            </div>
          ) : (
            <div className="sticky top-4 space-y-5 rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <p className="font-mono text-lg font-black text-[#3B82F6]">
                    {selected.orderNumber}
                  </p>
                  <p className="text-xs text-zinc-400">{formatDate(selected.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {onPrintOrder && (
                    <button
                      type="button"
                      onClick={() => onPrintOrder(selected)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-[#3B82F6]/15 px-3 py-2 text-xs font-bold text-[#93C5FD] transition hover:bg-[#3B82F6] hover:text-white"
                    >
                      <Printer className="h-3.5 w-3.5" /> Imprimer bon
                    </button>
                  )}
                  {selected.customerPhone && (
                    <>
                      <a
                        href={`tel:${selected.customerPhone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#3B82F6]" /> Appeler
                      </a>
                      <a
                        href={buildWhatsAppLink(selected)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <FaWhatsapp className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    </>
                  )}
                </div>
              </div>

              {/* 1-click status switcher */}
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Changer le statut en 1 clic
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={savingId === selected.id}
                      onClick={() => updateOrder(selected.id, { status: opt.value })}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        selected.status === opt.value
                          ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                          : 'border-white/10 bg-[#09090B] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer & Delivery */}
              <div className="grid gap-3 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-bold text-zinc-400 uppercase">Client</p>
                  <p className="mt-1 font-semibold text-white">{selected.customerName}</p>
                  <p className="text-zinc-300">{selected.customerPhone || '—'}</p>
                  {selected.notes && (
                    <p className="mt-1 text-amber-300">Note client : {selected.notes}</p>
                  )}
                </div>
                <div>
                  <p className="font-bold text-zinc-400 uppercase">Livraison</p>
                  <p className="mt-1 font-semibold text-white">
                    {selected.wilayaName}
                    {selected.commune ? ` · ${selected.commune}` : ''}
                  </p>
                  <p className="text-zinc-300">
                    {selected.deliveryType === 'STOP_DESK' ? 'Stop Desk (Bureau)' : 'À domicile'}
                    {selected.addressLine ? ` — ${selected.addressLine}` : ''}
                  </p>
                  {selected.promoCode && (
                    <p className="mt-1 font-semibold text-emerald-400">
                      Promo : {selected.promoCode} (−{formatCurrency(selected.discount)})
                    </p>
                  )}
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2">
                <p className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Articles commandés
                </p>
                {selected.items.map((item) => {
                  let vars: Record<string, string> | null = null
                  if (item.selectedVariants) {
                    try {
                      vars = JSON.parse(item.selectedVariants)
                    } catch {
                      vars = null
                    }
                  }
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#09090B] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {item.quantity}× {item.productName}
                        </p>
                        {item.packLabel && <p className="text-[#3B82F6]">{item.packLabel}</p>}
                        {vars && (
                          <p className="text-zinc-400">
                            {Object.entries(vars)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-white">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </div>
                  )
                })}
                <div className="flex justify-between pt-2 text-sm font-black text-white">
                  <span>
                    Sous-total {formatCurrency(selected.subtotal)} + Livraison{' '}
                    {formatCurrency(selected.shippingFee)}
                  </span>
                  <span className="text-[#3B82F6]">{formatCurrency(selected.total)}</span>
                </div>
              </div>

              {/* Tracking + Internal note */}
              <div className="space-y-3 border-t border-white/[0.08] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      N° Suivi transporteur (Tracking)
                    </label>
                    <input
                      type="text"
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value)}
                      placeholder="Ex: YAL-123456"
                      className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Note interne atelier
                    </label>
                    <input
                      type="text"
                      value={internalNoteInput}
                      onChange={(e) => setInternalNoteInput(e.target.value)}
                      placeholder="Note équipe..."
                      className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingId === selected.id}
                  onClick={() =>
                    updateOrder(selected.id, {
                      trackingNumber: trackingInput.trim() || null,
                      internalNote: internalNoteInput.trim() || null,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" /> Enregistrer tracking & note
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
