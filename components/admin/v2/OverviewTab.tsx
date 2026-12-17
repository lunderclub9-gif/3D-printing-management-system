'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { TrendingUp, Clock, Printer, Truck, Box, ArrowUpRight, MapPin, Package } from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'

interface OverviewData {
  kpis: {
    revToday: number
    rev7d: number
    rev30d: number
    pendingCount: number
    printingCount: number
    deliveredCount: number
    returnedCount: number
    deliveryRate: number
    returnRate: number
    newQuotesCount: number
    totalOrders: number
  }
  topProducts: Array<{ id: string; name: string; sku: string; qty: number; revenue: number }>
  topWilayas: Array<{ name: string; count: number; revenue: number }>
}

export default function OverviewTab({ onSwitchTab }: { onSwitchTab: (tab: string) => void }) {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setData(json.data)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-zinc-400">Chargement des statistiques...</div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
        Impossible de charger la vue d&apos;ensemble.
      </div>
    )
  }

  const { kpis, topProducts, topWilayas } = data

  const kpiCards = [
    {
      label: "Chiffre d'affaires (Jour)",
      value: formatCurrency(kpis.revToday),
      sub: `7j : ${formatCurrency(kpis.rev7d)}`,
      icon: TrendingUp,
      accent: 'text-[#3B82F6] bg-blue-500/15',
    },
    {
      label: "Chiffre d'affaires (30 jours)",
      value: formatCurrency(kpis.rev30d),
      sub: `${kpis.totalOrders} commandes totales`,
      icon: TrendingUp,
      accent: 'text-emerald-400 bg-emerald-500/15',
    },
    {
      label: 'En attente (Nouvelles)',
      value: String(kpis.pendingCount),
      sub: 'À confirmer par téléphone',
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/15',
    },
    {
      label: 'En impression',
      value: String(kpis.printingCount),
      sub: `${kpis.newQuotesCount} devis 3D nouveaux`,
      icon: Printer,
      accent: 'text-cyan-400 bg-cyan-500/15',
    },
    {
      label: 'Taux Livraison vs Retours',
      value: `${kpis.deliveryRate}% livré`,
      sub: `${kpis.deliveredCount} livrées · ${kpis.returnedCount} retours (${kpis.returnRate}%)`,
      icon: Truck,
      accent: 'text-[#3B82F6] bg-blue-500/15',
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpiCards.map((c) => {
          const Icon = c.icon
          return (
            <div key={c.label} className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">{c.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-black text-white">{c.value}</p>
              <p className="mt-1 text-xs text-zinc-400">{c.sub}</p>
            </div>
          )
        })}
      </div>

      {/* Rankings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase">
              <Package className="h-4 w-4 text-[#3B82F6]" /> Produits les plus vendus
            </h2>
            <button
              type="button"
              onClick={() => onSwitchTab('products')}
              className="text-xs font-semibold text-[#3B82F6] hover:underline"
            >
              Gérer le catalogue
            </button>
          </div>
          {topProducts.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">Aucune vente enregistrée.</p>
          ) : (
            <div className="space-y-2.5">
              {topProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#09090B] px-4 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-xs font-bold text-[#3B82F6]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{p.name}</p>
                      <p className="text-[11px] text-zinc-500">{p.sku}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-white">{p.qty} vendus</p>
                    <p className="text-xs text-zinc-400">{formatCurrency(p.revenue)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase">
              <MapPin className="h-4 w-4 text-[#3B82F6]" /> Wilayas les plus actives
            </h2>
            <button
              type="button"
              onClick={() => onSwitchTab('shipping')}
              className="text-xs font-semibold text-[#3B82F6] hover:underline"
            >
              Tarifs 58 Wilayas
            </button>
          </div>
          {topWilayas.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              Aucune commande wilaya pour le moment.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topWilayas.map((w, idx) => (
                <div
                  key={w.name}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#09090B] px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-xs font-bold text-zinc-300">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-white">{w.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">{w.count} cmd</p>
                    <p className="text-xs text-zinc-400">{formatCurrency(w.revenue)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Atelier quick shortcuts */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-400 uppercase">
          <Box className="h-4 w-4 text-[#3B82F6]" /> Accès rapide Atelier & Production
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: '/admin/inventory',
              title: 'Inventaire Filaments',
              desc: 'Stock PLA / PETG & mouvements',
            },
            {
              href: '/admin/print-queue',
              title: "File d'impression",
              desc: 'Jobs assignés aux imprimantes',
            },
            {
              href: '/admin/printers',
              title: 'Imprimantes 3D',
              desc: 'Parc machines & maintenance',
            },
            {
              href: '/admin/production',
              title: 'Production & Achats',
              desc: 'Logs atelier, achats & rapports',
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-4 transition hover:border-blue-500/40"
            >
              <div>
                <p className="text-sm font-bold text-white group-hover:text-[#3B82F6]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">{item.desc}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-500 group-hover:text-[#3B82F6]" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
