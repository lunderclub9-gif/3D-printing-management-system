import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Params = { params: Promise<{ id: string }> }

const VALID_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PRINT_QUEUE',
  'PRINTING',
  'PRINTED',
  'QUALITY_CHECK',
  'PACKAGING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
]

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const body = await request.json()
    const { status, trackingNumber, internalNote, logNote } = body as {
      status?: string
      trackingNumber?: string | null
      internalNote?: string | null
      logNote?: string
    }

    const existing = await prisma.order.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 })
    }

    if (status && !VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.update({
        where: { id },
        data: {
          ...(status !== undefined ? { status: status as never } : {}),
          ...(trackingNumber !== undefined ? { trackingNumber: trackingNumber || null } : {}),
          ...(internalNote !== undefined ? { internalNote: internalNote || null } : {}),
        },
        include: {
          statusLogs: { orderBy: { createdAt: 'asc' } },
        },
      })

      if (status && status !== existing.status) {
        await tx.orderStatusLog.create({
          data: {
            orderId: id,
            status: status as never,
            notes: logNote || `Statut mis à jour par ${auth.actor}`,
            changedBy: auth.actor,
          },
        })
      }

      return order
    })

    return NextResponse.json({ data: updated })
  } catch (error) {
    console.error('[PATCH /api/admin/orders/[id]/v2]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
