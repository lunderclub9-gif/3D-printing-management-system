'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  LayoutDashboard,
  ShoppingBag,
  Box,
  Package,
  Truck,
  Sliders,
  Layers,
  Printer,
  Cpu,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  LogOut,
  Factory,
  ExternalLink,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const ecommerceTabs = [
  {
    tab: 'overview',
    href: '/admin/dashboard?tab=overview',
    icon: LayoutDashboard,
    label: "Vue d'ensemble",
  },
  { tab: 'orders', href: '/admin/dashboard?tab=orders', icon: ShoppingBag, label: 'Commandes COD' },
  { tab: 'quotes', href: '/admin/dashboard?tab=quotes', icon: Box, label: 'Devis Sur Mesure' },
  { tab: 'labels', href: '/admin/dashboard?tab=labels', icon: Printer, label: 'Bons de livraison' },
  {
    tab: 'products',
    href: '/admin/dashboard?tab=products',
    icon: Package,
    label: 'Catalogue & Variantes',
  },
  {
    tab: 'shipping',
    href: '/admin/dashboard?tab=shipping',
    icon: Truck,
    label: '58 Wilayas & Promos',
  },
  { tab: 'cms', href: '/admin/dashboard?tab=cms', icon: Sliders, label: 'CMS & Pixels' },
]

const workshopLinks = [
  { href: '/admin/orders', icon: ShoppingBag, label: 'Commandes (Classique)' },
  { href: '/admin/products', icon: Package, label: 'Produits & Coûts' },
  { href: '/admin/inventory', icon: Layers, label: 'Inventaire Filaments' },
  { href: '/admin/production', icon: Factory, label: 'Production Atelier' },
  { href: '/admin/print-queue', icon: Printer, label: "File d'impression" },
  { href: '/admin/printers', icon: Cpu, label: 'Imprimantes 3D' },
  { href: '/admin/purchases', icon: ShoppingCart, label: 'Achats Atelier' },
  { href: '/admin/customers', icon: Users, label: 'Clients' },
  { href: '/admin/reports', icon: BarChart3, label: 'Rapports & ROI' },
  { href: '/admin/settings', icon: Settings, label: 'Paramètres & Sync' },
]

interface AdminSidebarProps {
  collapsed?: boolean
  onToggle?: () => void
  onCloseMobile?: () => void
}

export default function AdminSidebar({
  collapsed = false,
  onToggle,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const currentTab = searchParams.get('tab') ?? 'overview'
  const isDashboard = pathname === '/admin/dashboard'

  const handleSignOut = async () => {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabase = createClient()
      await supabase.auth.signOut()
    }
    await fetch('/api/auth/admin-logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-white/[0.08] bg-[#111114] text-zinc-200 transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-3">
        {!collapsed && (
          <Link
            href="/admin/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/lunder-logo.png"
              alt="Lunder's 3D Studio"
              className="h-9 w-9 rounded-full object-cover ring-1 ring-[#EF4444]/40"
            />
            <div className="leading-none">
              <span className="text-sm font-extrabold text-white">
                LUNDER&apos;S <span className="text-[#EF4444]">3D</span>
              </span>
              <span className="block text-[9px] font-bold tracking-widest text-zinc-400 uppercase">
                ADMIN STUDIO
              </span>
            </div>
          </Link>
        )}

        <div className="flex items-center gap-1">
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Fermer la navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className="hidden rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:block"
              aria-label="Réduire la barre"
            >
              <ChevronLeft
                className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')}
              />
            </button>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {/* Section 1: E-commerce */}
        <div>
          {!collapsed && (
            <p className="mb-2 px-2.5 text-[10px] font-bold tracking-widest text-[#3B82F6] uppercase">
              E-commerce (V2)
            </p>
          )}
          <ul className="space-y-1">
            {ecommerceTabs.map(({ tab, href, icon: Icon, label }) => {
              const active = isDashboard && currentTab === tab
              return (
                <li key={tab}>
                  <Link
                    href={href}
                    onClick={onCloseMobile}
                    title={collapsed ? label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                      active
                        ? 'bg-[#3B82F6] text-white shadow-sm shadow-blue-500/25'
                        : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white',
                      collapsed && 'justify-center px-2'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Section 2: Atelier & Production (preserved routes) */}
        <div>
          {!collapsed && (
            <p className="mb-2 px-2.5 text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
              Atelier & Production
            </p>
          )}
          <ul className="space-y-1">
            {workshopLinks.map(({ href, icon: Icon, label }) => {
              const active = pathname === href || pathname.startsWith(href + '/')
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onCloseMobile}
                    title={collapsed ? label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white',
                      collapsed && 'justify-center px-2'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>

      {/* Footer actions */}
      <div className="space-y-1 border-t border-white/[0.08] p-2.5">
        <Link
          href="/"
          target="_blank"
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-white',
            collapsed && 'justify-center px-2'
          )}
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {!collapsed && 'Voir la boutique'}
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-red-500/10 hover:text-[#EF4444]',
            collapsed && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && 'Déconnexion'}
        </button>
      </div>
    </aside>
  )
}
