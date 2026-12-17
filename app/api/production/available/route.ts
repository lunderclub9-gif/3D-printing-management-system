import { NextResponse } from 'next/server'
import { getAvailableProductionStock } from '@/lib/data/production'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response
  try {
    const data = await getAvailableProductionStock()
    return NextResponse.json({ data })
  } catch (error) {
    console.error('[GET /api/production/available]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
