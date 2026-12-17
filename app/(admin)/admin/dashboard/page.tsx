import { Suspense } from 'react'
import DashboardShell from '@/components/admin/v2/DashboardShell'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Dashboard | Admin Studio' }

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center bg-[#09090B] text-sm text-zinc-400">
          Chargement du tableau de bord...
        </div>
      }
    >
      <DashboardShell />
    </Suspense>
  )
}
