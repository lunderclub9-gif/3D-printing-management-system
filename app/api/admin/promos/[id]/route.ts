import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const body = await request.json()

    const promo = await prisma.promoCode.update({
      where: { id },
      data: {
        ...(body.code !== undefined && { code: String(body.code).trim().toUpperCase() }),
        ...(body.discountType !== undefined && {
          discountType: body.discountType === 'FIXED' ? 'FIXED' : 'PERCENT',
        }),
        ...(body.discountValue !== undefined && { discountValue: Number(body.discountValue) }),
        ...(body.minOrderAmount !== undefined && {
          minOrderAmount: body.minOrderAmount ? Number(body.minOrderAmount) : null,
        }),
        ...(body.maxUses !== undefined && {
          maxUses: body.maxUses ? Number(body.maxUses) : null,
        }),
        ...(body.expiresAt !== undefined && {
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        }),
        ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
      },
    })

    return NextResponse.json({
      data: {
        ...promo,
        discountValue: Number(promo.discountValue),
        minOrderAmount: promo.minOrderAmount !== null ? Number(promo.minOrderAmount) : null,
      },
    })
  } catch (error) {
    console.error('[PATCH /api/admin/promos/[id]]', error)
    return NextResponse.json({ error: 'Erreur mise à jour code promo' }, { status: 400 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    await prisma.promoCode.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[DELETE /api/admin/promos/[id]]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
