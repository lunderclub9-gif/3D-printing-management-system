import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const wilayaCode = searchParams.get('wilayaCode')
    const q = searchParams.get('q')?.trim()
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(status && status !== 'ALL' ? { status: status as never } : {}),
        ...(wilayaCode && wilayaCode !== 'ALL' ? { wilayaCode: Number(wilayaCode) } : {}),
        ...((from || to) && {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59.999Z') } : {}),
          },
        }),
        ...(q
          ? {
              OR: [
                { orderNumber: { contains: q } },
                { customerName: { contains: q } },
                { customerPhone: { contains: q } },
                { user: { name: { contains: q } } },
                { user: { phone: { contains: q } } },
              ],
            }
          : {}),
      },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        address: true,
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
        statusLogs: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    return NextResponse.json({
      data: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        customerName: o.customerName ?? o.user?.name ?? 'Client',
        customerPhone: o.customerPhone ?? o.user?.phone ?? '',
        customerEmail: o.user?.email ?? null,
        wilayaCode: o.wilayaCode,
        wilayaName: o.wilayaName ?? o.address?.province ?? '',
        commune: o.commune ?? o.address?.city ?? '',
        addressLine: o.addressLine ?? o.address?.street ?? '',
        deliveryType: o.deliveryType,
        promoCode: o.promoCode,
        source: o.source,
        trackingNumber: o.trackingNumber,
        notes: o.notes,
        internalNote: o.internalNote,
        subtotal: Number(o.subtotal),
        shippingFee: Number(o.shippingFee),
        discount: Number(o.discount),
        total: Number(o.total),
        createdAt: o.createdAt.toISOString(),
        items: o.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.productNameSnapshot || item.product.name,
          sku: item.product.sku,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          totalPrice: Number(item.totalPrice),
          packLabel: item.packLabel,
          selectedVariants: item.selectedVariants,
        })),
        statusLogs: o.statusLogs.map((l) => ({
          id: l.id,
          status: l.status,
          notes: l.notes,
          createdAt: l.createdAt.toISOString(),
        })),
      })),
    })
  } catch (error) {
    console.error('[GET /api/admin/orders/v2]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
