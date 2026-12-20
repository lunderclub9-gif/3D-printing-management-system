'use client'

import { createContext, Suspense, useContext, useState } from 'react'
import { usePathname } from 'next/navigation'
import AdminSidebar from '@/components/layout/AdminSidebar'

const AdminMobileNavContext = createContext<(() => void) | undefined>(undefined)

export function useAdminMobileNav() {
  return useContext(AdminMobileNavContext)
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const isV2Dashboard = pathname === '/admin/dashboard'

  return (
    <AdminMobileNavContext.Provider value={() => setMobileOpen(true)}>
      <div
        className={`flex h-screen overflow-hidden print:block print:h-auto print:overflow-visible print:bg-white print:text-black ${
          isV2Dashboard ? 'bg-[#09090B] text-zinc-100' : 'bg-slate-100 text-slate-900'
        }`}
      >
        {/* Desktop Sidebar */}
        <div className="hidden h-full lg:block print:hidden">
          <Suspense fallback={<div className="h-full w-64 bg-[#111114]" />}>
            <AdminSidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
          </Suspense>
        </div>

        {/* Mobile Drawer Sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 h-full">
              <Suspense fallback={<div className="h-full w-64 bg-[#111114]" />}>
                <AdminSidebar onCloseMobile={() => setMobileOpen(false)} />
              </Suspense>
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col overflow-hidden print:block print:overflow-visible">
          {children}
        </div>
      </div>
    </AdminMobileNavContext.Provider>
  )
}
