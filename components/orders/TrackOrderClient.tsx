'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Search,
  Package,
  CheckCircle2,
  Printer,
  Truck,
  PackageCheck,
  MapPin,
  XCircle,
} from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils/format'

interface TrackedOrder {
  orderNumber: string
  maskedCustomer: string
  wilayaName: string
  wilayaCode: number | null
  deliveryType: string
  status: string
  trackingNumber: string | null
  subtotal: number
  shippingFee: number
  discount: number
  total: number
  createdAt: string
  items: Array<{
    name: string
    slug: string
    quantity: number
    unitPrice: number
    totalPrice: number
    packLabel: string | null
    selectedVariants: string | null
  }>
  statusLogs: Array<{
    id: string
    status: string
    notes: string | null
    createdAt: string
  }>
}

const TIMELINE_STEPS = [
  { key: 'NEW', label: 'Nouvelle', icon: Package },
  { key: 'CONFIRMED', label: 'Confirmée', icon: CheckCircle2 },
  { key: 'PRINTING', label: 'En impression', icon: Printer },
  { key: 'SHIPPED', label: 'Expédiée', icon: Truck },
  { key: 'DELIVERED', label: 'Livrée', icon: PackageCheck },
]

function resolveStageIndex(status: string): number {
  if (status === 'PENDING') return 0
  if (status === 'CONFIRMED') return 1
  if (['IN_PRINT_QUEUE', 'PRINTING', 'PRINTED', 'QUALITY_CHECK', 'PACKAGING'].includes(status)) {
    return 2
  }
  if (status === 'SHIPPED') return 3
  if (status === 'DELIVERED') return 4
  return -1
}

export default function TrackOrderClient() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(initialQuery)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [orders, setOrders] = useState<TrackedOrder[]>([])

  const searchOrder = async (qValue: string) => {
    const trimmed = qValue.trim()
    if (!trimmed) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(trimmed)}`)
      const json = await res.json()
      if (!res.ok) {
        setOrders([])
        setError(json.error || 'Aucune commande trouvée.')
      } else {
        setOrders(json.data ?? [])
      }
    } catch {
      setError('Erreur de connexion.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const trimmed = initialQuery.trim()
    if (!trimmed) return
    let active = true
    fetch(`/api/orders/track?q=${encodeURIComponent(trimmed)}`)
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return
        if (!ok) {
          setOrders([])
          setError(json.error || 'Aucune commande trouvée.')
        } else {
          setError('')
          setOrders(json.data ?? [])
        }
      })
      .catch(() => {
        if (active) setError('Erreur de connexion.')
      })
    return () => {
      active = false
    }
  }, [initialQuery])

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          searchOrder(query)
        }}
        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111114] p-4 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Code commande (ex: LND-XXXX) ou numéro de téléphone (0550...)"
            className="h-12 w-full rounded-xl border border-white/10 bg-[#09090B] pr-4 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-xl bg-[#3B82F6] px-6 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? 'Recherche...' : 'Rechercher'}
        </button>
      </form>

      {error && (
        <div className="mt-6 rounded-2xl border border-red-500/35 bg-red-500/10 p-5 text-center text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-8 space-y-6">
        {orders.map((order) => {
          const activeStage = resolveStageIndex(order.status)
          const isTerminated = order.status === 'CANCELLED' || order.status === 'RETURNED'

          return (
            <div
              key={order.orderNumber}
              className="rounded-3xl border border-white/[0.08] bg-[#111114] p-6"
            >
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <span className="font-mono text-lg font-black text-[#3B82F6]">
                    {order.orderNumber}
                  </span>
                  <p className="mt-1 text-xs text-zinc-400">
                    Client : <strong className="text-zinc-200">{order.maskedCustomer}</strong> ·{' '}
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#09090B] px-3 py-1 text-xs font-semibold text-zinc-200">
                    <MapPin className="h-3.5 w-3.5 text-[#3B82F6]" />
                    {order.wilayaName} (
                    {order.deliveryType === 'STOP_DESK' ? 'Stop Desk' : 'Domicile'})
                  </span>
                  <p className="mt-1.5 text-lg font-black text-white">
                    {formatCurrency(order.total)}
                  </p>
                </div>
              </div>

              {/* Timeline */}
              {isTerminated ? (
                <div className="my-6 flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">
                  <XCircle className="h-5 w-5 shrink-0" />
                  Commande {order.status === 'CANCELLED' ? 'annulée' : 'retournée'}.
                </div>
              ) : (
                <div className="my-7">
                  <div className="grid grid-cols-5 gap-2">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const Icon = step.icon
                      const done = idx <= activeStage
                      const current = idx === activeStage
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                              current
                                ? 'border-[#3B82F6] bg-[#3B82F6] text-white shadow-lg shadow-blue-500/30'
                                : done
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                  : 'border-white/15 bg-[#09090B] text-zinc-600'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <span
                            className={`mt-2 text-[11px] font-semibold sm:text-xs ${
                              done ? 'text-white' : 'text-zinc-500'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {order.trackingNumber && (
                <div className="mb-5 rounded-xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-xs text-blue-200">
                  Numéro de suivi transporteur :{' '}
                  <strong className="font-mono text-white">{order.trackingNumber}</strong>
                </div>
              )}

              {/* Items */}
              <div className="space-y-2">
                <p className="text-xs font-bold tracking-wider text-zinc-400 uppercase">Articles</p>
                {order.items.map((item, i) => {
                  let parsedVariants: Record<string, string> | null = null
                  if (item.selectedVariants) {
                    try {
                      parsedVariants = JSON.parse(item.selectedVariants)
                    } catch {
                      parsedVariants = null
                    }
                  }
                  return (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#09090B] px-4 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {item.quantity}× {item.name}
                        </p>
                        {item.packLabel && (
                          <p className="text-xs text-[#3B82F6]">{item.packLabel}</p>
                        )}
                        {parsedVariants && (
                          <p className="text-xs text-zinc-400">
                            {Object.entries(parsedVariants)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-zinc-200">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
