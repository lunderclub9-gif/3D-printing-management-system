import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'

export async function POST(request: NextRequest) {
  try {
    await ensureV2Seeded(prisma)
    const body = await request.json()
    const rawCode = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : ''
    const subtotal = Number(body?.subtotal ?? 0)

    if (!rawCode) {
      return NextResponse.json({ error: 'Veuillez saisir un code promo.' }, { status: 400 })
    }

    const promo = await prisma.promoCode.findUnique({ where: { code: rawCode } })
    if (!promo || !promo.isActive) {
      return NextResponse.json({ error: 'Code promo invalide ou inactif.' }, { status: 404 })
    }

    if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: 'Ce code promo a expiré.' }, { status: 400 })
    }

    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      return NextResponse.json(
        { error: 'Ce code promo a atteint sa limite d’utilisations.' },
        { status: 400 }
      )
    }

    if (promo.minOrderAmount !== null && subtotal < Number(promo.minOrderAmount)) {
      return NextResponse.json(
        { error: `Minimum de commande requis : ${Number(promo.minOrderAmount)} DA.` },
        { status: 400 }
      )
    }

    const value = Number(promo.discountValue)
    const discountAmount =
      promo.discountType === 'PERCENT'
        ? Math.round((subtotal * Math.min(100, Math.max(0, value))) / 100)
        : Math.min(subtotal, Math.max(0, value))

    return NextResponse.json({
      data: {
        valid: true,
        code: promo.code,
        discountType: promo.discountType,
        discountValue: value,
        discountAmount,
      },
    })
  } catch (error) {
    console.error('[POST /api/promo/validate]', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
