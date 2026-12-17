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
              ],
            }
          : {}),
      },
      include: {
        user: { select: { name: true, phone: true } },
        address: true,
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const headers = [
      'Code',
      'Date',
      'Client',
      'Telephone',
      'Wilaya',
      'Commune',
      'Adresse',
      'Livraison',
      'Articles',
      'Promo',
      'Sous-total (DA)',
      'Frais Livraison (DA)',
      'Remise (DA)',
      'Total COD (DA)',
      'Statut',
      'Tracking',
    ]

    const rows = orders.map((o) => {
      const itemsText = o.items
        .map((i) => {
          const name = i.productNameSnapshot || i.product.name
          const pack = i.packLabel ? ` [${i.packLabel}]` : ''
          return `${i.quantity}x ${name}${pack}`
        })
        .join(' | ')

      return [
        o.orderNumber,
        o.createdAt.toISOString().slice(0, 10),
        o.customerName ?? o.user?.name ?? 'Client',
        o.customerPhone ?? o.user?.phone ?? '',
        o.wilayaName ?? o.address?.province ?? '',
        o.commune ?? o.address?.city ?? '',
        o.addressLine ?? o.address?.street ?? '',
        o.deliveryType === 'STOP_DESK' ? 'Stop Desk' : 'Domicile',
        itemsText,
        o.promoCode ?? '',
        String(Number(o.subtotal)),
        String(Number(o.shippingFee)),
        String(Number(o.discount)),
        String(Number(o.total)),
        o.status,
        o.trackingNumber ?? '',
      ]
    })

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n')

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="lunder3d-commandes-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/orders/export]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
