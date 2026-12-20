'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { LayoutDashboard, ShoppingBag, Box, Package, Truck, Sliders, Printer } from 'lucide-react'
import AdminHeader from '@/components/layout/AdminHeader'
import OverviewTab from './OverviewTab'
import OrdersTab, { type AdminOrder } from './OrdersTab'
import QuotesTab, { type AdminQuote } from './QuotesTab'
import ProductsTab from './ProductsTab'
import ShippingPromosTab from './ShippingPromosTab'
import CmsTab from './CmsTab'
import DeliverySlipsTab from './DeliverySlipsTab'
import { type DeliverySlipDraft, orderToDeliverySlip, quoteToDeliverySlip } from './delivery-slip'

const TABS = [
  { id: 'overview', label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: 'orders', label: 'Commandes COD', icon: ShoppingBag },
  { id: 'quotes', label: 'Sur Mesure 3D', icon: Box },
  { id: 'labels', label: 'Bons de livraison', icon: Printer },
  { id: 'products', label: 'Catalogue & Variantes', icon: Package },
  { id: 'shipping', label: '58 Wilayas & Promos', icon: Truck },
  { id: 'cms', label: 'CMS & Pixels', icon: Sliders },
]

export default function DashboardShell() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const activeTab = searchParams.get('tab') ?? 'overview'
  const [printDraft, setPrintDraft] = useState<DeliverySlipDraft | null>(null)
  const [draftVersion, setDraftVersion] = useState(0)

  const switchTab = (tab: string) => {
    router.push(`/admin/dashboard?tab=${tab}`)
  }

  const handlePrintOrder = (order: AdminOrder) => {
    setPrintDraft(orderToDeliverySlip(order))
    setDraftVersion((v) => v + 1)
    switchTab('labels')
  }

  const handlePrintQuote = (quote: AdminQuote) => {
    setPrintDraft(quoteToDeliverySlip(quote))
    setDraftVersion((v) => v + 1)
    switchTab('labels')
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#09090B] text-zinc-100 print:block print:overflow-visible print:bg-white print:text-black">
      <div className="print:hidden">
        <AdminHeader
          dark
          title="LUNDER'S 3D STUDIO · Admin"
          rightSlot={
            <span className="hidden rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-[#3B82F6] sm:inline-block">
              Mode Studio Dark
            </span>
          }
        />
      </div>

      {/* Horizontal tab bar (ergonomic on mobile & desktop, hidden on print) */}
      <div className="border-b border-white/[0.08] bg-[#111114]/80 px-4 py-2.5 sm:px-6 print:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#3B82F6] text-white shadow-sm shadow-blue-500/25'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 print:overflow-visible print:p-0">
        {activeTab === 'overview' && <OverviewTab onSwitchTab={switchTab} />}
        {activeTab === 'orders' && <OrdersTab onPrintOrder={handlePrintOrder} />}
        {activeTab === 'quotes' && <QuotesTab onPrintQuote={handlePrintQuote} />}
        {activeTab === 'labels' && (
          <DeliverySlipsTab key={draftVersion} initialDraft={printDraft} />
        )}
        {activeTab === 'products' && <ProductsTab />}
        {activeTab === 'shipping' && <ShippingPromosTab />}
        {activeTab === 'cms' && <CmsTab />}
      </div>
    </div>
  )
}
