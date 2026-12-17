import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    await ensureV2Seeded(prisma)
    const wilayas = await prisma.wilayaTariff.findMany({
      orderBy: { code: 'asc' },
    })

    return NextResponse.json({
      data: wilayas.map((w) => ({
        ...w,
        stopDeskFee: Number(w.stopDeskFee),
        homeDeliveryFee: Number(w.homeDeliveryFee),
        freeShippingThreshold:
          w.freeShippingThreshold !== null ? Number(w.freeShippingThreshold) : null,
      })),
    })
  } catch (error) {
    console.error('[GET /api/admin/wilayas]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const body = await request.json()
    const items = Array.isArray(body) ? body : [body]

    await prisma.$transaction(
      items.map((w) =>
        prisma.wilayaTariff.update({
          where: { code: Number(w.code) },
          data: {
            ...(w.stopDeskFee !== undefined && { stopDeskFee: Number(w.stopDeskFee) }),
            ...(w.homeDeliveryFee !== undefined && { homeDeliveryFee: Number(w.homeDeliveryFee) }),
            ...(w.freeShippingThreshold !== undefined && {
              freeShippingThreshold:
                w.freeShippingThreshold === null || w.freeShippingThreshold === ''
                  ? null
                  : Number(w.freeShippingThreshold),
            }),
            ...(w.isActive !== undefined && { isActive: Boolean(w.isActive) }),
          },
        })
      )
    )

    const updated = await prisma.wilayaTariff.findMany({ orderBy: { code: 'asc' } })
    return NextResponse.json({
      data: updated.map((w) => ({
        ...w,
        stopDeskFee: Number(w.stopDeskFee),
        homeDeliveryFee: Number(w.homeDeliveryFee),
        freeShippingThreshold:
          w.freeShippingThreshold !== null ? Number(w.freeShippingThreshold) : null,
      })),
    })
  } catch (error) {
    console.error('[PATCH /api/admin/wilayas]', error)
    return NextResponse.json({ error: 'Erreur lors de la mise à jour des tarifs' }, { status: 500 })
  }
}
