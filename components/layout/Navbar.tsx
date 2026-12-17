'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useSyncExternalStore } from 'react'
import { ShoppingCart, Menu, X, Search, PackageCheck, Sparkles } from 'lucide-react'
import { useCartStore } from '@/stores/cart.store'
import { useSiteSettings } from '@/app/providers'
import { cn } from '@/lib/utils/cn'

const navLinks = [
  { href: '/', label: 'Accueil' },
  { href: '/products', label: 'Boutique' },
  { href: '/sur-mesure', label: 'Sur Mesure 3D' },
  { href: '/suivre', label: 'Suivre ma commande' },
]

export default function Navbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const itemCount = useCartStore((s) => s.itemCount())
  const openDrawer = useCartStore((s) => s.openDrawer)
  const settings = useSiteSettings()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="sticky top-0 z-40">
      {/* Configurable Announcement Bar */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="border-b border-blue-500/20 bg-gradient-to-r from-[#09090B] via-[#111827] to-[#09090B] px-3 py-2 text-center text-xs font-medium text-zinc-200">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>{settings.announcementText}</span>
          </span>
        </div>
      )}

      <header
        className={cn(
          'border-b border-white/[0.08] transition-all duration-300',
          scrolled
            ? 'bg-[#09090B]/95 shadow-lg shadow-black/40 backdrop-blur-md'
            : 'bg-[#09090B]/90 backdrop-blur-sm'
        )}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/lunder-logo.png"
              alt="Lunder's 3D Studio"
              className="h-10 w-10 rounded-full object-cover ring-1 ring-[#EF4444]/40"
            />
            <div className="leading-none">
              <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                LUNDER&apos;S <span className="text-[#EF4444]">3D</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                STUDIO ALGÉRIE
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => {
              const active =
                link.href === '/'
                  ? pathname === '/'
                  : pathname === link.href || pathname.startsWith(link.href + '/')
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-blue-500/15 text-[#3B82F6]'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href="/products"
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
              aria-label="Rechercher un produit"
            >
              <Search className="h-5 w-5" />
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-[#111114] px-3.5 py-2 text-sm font-semibold text-white transition hover:border-blue-500/40 hover:bg-white/[0.06]"
              aria-label="Ouvrir le panier"
            >
              <ShoppingCart className="h-4 w-4 text-[#3B82F6]" />
              <span>Panier</span>
              {mounted && itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1.5 text-[11px] font-bold text-white">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
            <Link
              href="/sur-mesure"
              className="rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Devis 3D
            </Link>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              href="/suivre"
              className="rounded-lg p-2 text-zinc-300 hover:bg-white/[0.06]"
              aria-label="Suivre ma commande"
            >
              <PackageCheck className="h-5 w-5" />
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              className="relative rounded-lg p-2 text-zinc-200 hover:bg-white/[0.06]"
              aria-label="Panier"
            >
              <ShoppingCart className="h-5 w-5" />
              {mounted && itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen((p) => !p)}
              aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={open}
              className="rounded-lg p-2 text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile Drawer Menu */}
        {open && (
          <div className="border-t border-white/[0.08] bg-[#09090B] px-4 pb-4 md:hidden">
            <div className="mt-2 flex flex-col gap-1">
              {navLinks.map((link) => {
                const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'rounded-xl px-3.5 py-2.5 text-sm font-medium',
                      active
                        ? 'bg-blue-500/15 text-[#3B82F6]'
                        : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                    )}
                  >
                    {link.label}
                  </Link>
                )
              })}
              <Link
                href="/admin/dashboard"
                onClick={() => setOpen(false)}
                className="mt-1 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-400 hover:text-white"
              >
                Espace Admin
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  )
}
