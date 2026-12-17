import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import type { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response
  try {
    const colors = await prisma.productionColor.findMany({
      orderBy: { name: 'asc' },
    })
    return NextResponse.json({ data: colors })
  } catch (error) {
    console.error('[GET /api/admin/production-colors]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response
  try {
    const body = await request.json()
    const { name, colorHex } = body
    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

    const color = await prisma.productionColor.create({
      data: { name, colorHex: colorHex || null },
    })
    return NextResponse.json({ data: color }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/production-colors]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
