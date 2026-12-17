'use client'

import { Menu } from 'lucide-react'
import { useAdminMobileNav } from '@/app/(admin)/layout'

interface AdminHeaderProps {
  title: string
  onMenuToggle?: () => void
  dark?: boolean
  rightSlot?: React.ReactNode
}

export default function AdminHeader({
  title,
  onMenuToggle,
  dark = false,
  rightSlot,
}: AdminHeaderProps) {
  const openDrawer = useAdminMobileNav()
  const handleToggle = onMenuToggle ?? openDrawer

  if (dark) {
    return (
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#111114] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">{title}</h1>
        </div>
        <div className="flex items-center gap-3">{rightSlot}</div>
      </header>
    )
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleToggle}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {rightSlot}
        <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#3B82F6] to-blue-700 text-xs font-bold text-white">
          L
        </div>
      </div>
    </header>
  )
}
