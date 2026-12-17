import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } })
    return NextResponse.json({
      data: promos.map((p) => ({
        ...p,
        discountValue: Number(p.discountValue),
        minOrderAmount: p.minOrderAmount !== null ? Number(p.minOrderAmount) : null,
      })),
    })
  } catch (error) {
    console.error('[GET /api/admin/promos]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const body = await request.json()
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
    if (!code) {
      return NextResponse.json({ error: 'Le code promo est requis' }, { status: 400 })
    }

    const promo = await prisma.promoCode.create({
      data: {
        code,
        discountType: body.discountType === 'FIXED' ? 'FIXED' : 'PERCENT',
        discountValue: Number(body.discountValue ?? 10),
        minOrderAmount: body.minOrderAmount ? Number(body.minOrderAmount) : null,
        maxUses: body.maxUses ? Number(body.maxUses) : null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        isActive: body.isActive ?? true,
      },
    })

    return NextResponse.json(
      {
        data: {
          ...promo,
          discountValue: Number(promo.discountValue),
          minOrderAmount: promo.minOrderAmount !== null ? Number(promo.minOrderAmount) : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/admin/promos]', error)
    return NextResponse.json({ error: 'Code promo déjà existant ou invalide' }, { status: 400 })
  }
}
