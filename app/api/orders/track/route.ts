import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { maskCustomerName } from '@/lib/utils/format'
import { normalizeAlgerianPhone } from '@/lib/validations/cod'

/**
 * Public order tracking endpoint.
 * STRICT PRIVACY: never returns full street address, commune, email, internal notes,
 * or full customer phone number.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const rawQuery = (searchParams.get('q') ?? '').trim()

    if (!rawQuery || rawQuery.length < 4) {
      return NextResponse.json(
        { error: 'Veuillez entrer un code commande (ex: LND-XXXX) ou votre numéro de téléphone.' },
        { status: 400 }
      )
    }

    const normalizedPhone = normalizeAlgerianPhone(rawQuery)
    const isPhoneSearch = /^0[567]\d{8}$/.test(normalizedPhone)
    const upperCode = rawQuery.toUpperCase()

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(isPhoneSearch
          ? {
              OR: [{ customerPhone: normalizedPhone }, { user: { phone: normalizedPhone } }],
            }
          : {
              orderNumber: upperCode,
            }),
      },
      include: {
        user: { select: { name: true } },
        address: { select: { province: true } },
        items: {
          include: {
            product: { select: { name: true, slug: true } },
          },
        },
        statusLogs: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, status: true, notes: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })

    if (orders.length === 0) {
      return NextResponse.json(
        { error: 'Aucune commande trouvée avec cet identifiant.' },
        { status: 404 }
      )
    }

    const safePayload = orders.map((o) => ({
      orderNumber: o.orderNumber,
      maskedCustomer: maskCustomerName(o.customerName ?? o.user?.name),
      wilayaName: o.wilayaName ?? o.address?.province ?? 'Algérie',
      wilayaCode: o.wilayaCode,
      deliveryType: o.deliveryType,
      status: o.status,
      trackingNumber: o.trackingNumber,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      discount: Number(o.discount),
      total: Number(o.total),
      createdAt: o.createdAt.toISOString(),
      items: o.items.map((item) => ({
        name: item.productNameSnapshot || item.product.name,
        slug: item.product.slug,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
        packLabel: item.packLabel,
        selectedVariants: item.selectedVariants,
      })),
      statusLogs: o.statusLogs.map((log) => ({
        id: log.id,
        status: log.status,
        notes: log.notes,
        createdAt: log.createdAt.toISOString(),
      })),
    }))

    return NextResponse.json({ data: safePayload })
  } catch (error) {
    console.error('[GET /api/orders/track]', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
