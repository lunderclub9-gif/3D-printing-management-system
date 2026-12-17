import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response
  try {
    const materials = await prisma.filamentMaterial.findMany({ orderBy: { name: 'asc' } })
    return NextResponse.json({ data: materials })
  } catch (error) {
    console.error('[GET /api/inventory/materials]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
