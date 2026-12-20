import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Params = { params: Promise<{ id: string }> }

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const orderId = id?.trim()
    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Identifiant de commande invalide' },
        { status: 400 }
      )
    }

    const deletedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        select: { id: true, orderNumber: true },
      })

      if (!existing) {
        return null
      }

      // Supprimer d'abord les dépendances (notamment print_jobs qui utilise ON DELETE RESTRICT)
      await tx.printJob.deleteMany({ where: { orderId } })
      await tx.orderItem.deleteMany({ where: { orderId } })
      await tx.orderStatusLog.deleteMany({ where: { orderId } })
      await tx.quotation.deleteMany({ where: { orderId } })
      await tx.invoice.deleteMany({ where: { orderId } })
      await tx.order.delete({ where: { id: orderId } })

      return existing
    })

    if (!deletedOrder) {
      return NextResponse.json({ success: false, error: 'Commande introuvable' }, { status: 404 })
    }

    try {
      revalidatePath('/admin/dashboard')
      revalidatePath('/admin/orders')
    } catch {
      // Hors runtime Next.js (ex: tests unitaires), ignorer revalidatePath
    }

    return NextResponse.json({
      success: true,
      id: deletedOrder.id,
      orderNumber: deletedOrder.orderNumber,
    })
  } catch (error) {
    console.error('[DELETE /api/admin/orders/[id]]', error)
    const message =
      error instanceof Error && error.message
        ? `Erreur lors de la suppression : ${error.message}`
        : 'Erreur interne lors de la suppression de la commande'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
