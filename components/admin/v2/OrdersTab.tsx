'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Download,
  Phone,
  Search,
  Save,
  RefreshCw,
  Printer,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react'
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
  const [deleteTarget, setDeleteTarget] = useState<AdminOrder | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [toast, setToast] = useState<{
    type: 'success' | 'error'
    message: string
    detail?: string
  } | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!deleteTarget) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        setDeleteTarget(null)
        setDeleteError(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleteTarget, deleting])

  const requestDelete = (order: AdminOrder) => {
    setDeleteError(null)
    setDeleteTarget(order)
  }

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setDeleteError(null)

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      })
      const json = (await res.json().catch(() => null)) as {
        success?: boolean
        error?: string
      } | null

      if (!res.ok || !json?.success) {
        const errMsg = json?.error || 'Impossible de supprimer la commande.'
        setDeleteError(errMsg)
        setToast({ type: 'error', message: 'Échec de la suppression', detail: errMsg })
        return
      }

      const deletedId = deleteTarget.id
      const deletedNumber = deleteTarget.orderNumber
      const remaining = orders.filter((o) => o.id !== deletedId)
      setOrders(remaining)
      if (selected?.id === deletedId) {
        const nextSel = remaining[0] ?? null
        setSelected(nextSel)
        setTrackingInput(nextSel?.trackingNumber ?? '')
        setInternalNoteInput(nextSel?.internalNote ?? '')
      }
      setDeleteTarget(null)
      setToast({
        type: 'success',
        message: 'Commande supprimée',
        detail: deletedNumber,
      })
    } catch {
      const errMsg = 'Erreur réseau lors de la suppression de la commande.'
      setDeleteError(errMsg)
      setToast({ type: 'error', message: 'Échec de la suppression', detail: errMsg })
    } finally {
      setDeleting(false)
    }
  }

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
                      <div className="mt-2 flex items-center justify-end gap-1.5">
                        {onPrintOrder && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onPrintOrder(order)
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 hover:text-white"
                          >
                            🖨️ Imprimer bon
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            requestDelete(order)
                          }}
                          title="Supprimer la commande"
                          aria-label={`Supprimer la commande ${order.orderNumber}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/25 bg-[#09090B] text-red-400/80 transition hover:border-[#EF4444] hover:bg-red-500/15 hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
                  <button
                    type="button"
                    onClick={() => requestDelete(selected)}
                    title="Supprimer la commande"
                    aria-label={`Supprimer la commande ${selected.orderNumber}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 transition hover:border-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Supprimer
                  </button>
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

      {/* Confirmation Modal (Dark Studio) */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-order-modal-title"
          onClick={() => {
            if (!deleting) {
              setDeleteTarget(null)
              setDeleteError(null)
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#111114] p-6 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15 text-[#EF4444]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="delete-order-modal-title" className="text-base font-extrabold text-white">
                    Supprimer la commande ?
                  </h3>
                  <p className="text-xs text-zinc-400">Action irréversible</p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteTarget(null)
                  setDeleteError(null)
                }}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">Commande</span>
                <span className="font-mono font-black text-[#3B82F6]">
                  {deleteTarget.orderNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">ID base</span>
                <span className="font-mono text-[11px] text-zinc-300">{deleteTarget.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">Client</span>
                <span className="font-semibold text-white">{deleteTarget.customerName}</span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-300">
              Cette action est <strong className="text-[#EF4444]">irréversible</strong>. La commande{' '}
              <span className="font-mono font-bold text-white">{deleteTarget.orderNumber}</span> et
              toutes ses lignes associées seront définitivement supprimées.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-300"
              >
                {deleteError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteTarget(null)
                  setDeleteError(null)
                }}
                className="rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-xs font-bold text-zinc-300 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-red-500/25 transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" /> Supprimer définitivement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast feedback */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs shadow-2xl ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-[#111114] text-emerald-300'
              : 'border-red-500/40 bg-[#111114] text-red-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" />
          )}
          <div>
            <p className="font-bold text-white">{toast.message}</p>
            {toast.detail && <p className="text-[11px] opacity-85">{toast.detail}</p>}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fermer la notification"
            className="ml-1 rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
