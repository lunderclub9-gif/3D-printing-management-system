import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'
import { createCodOrderSchema } from '@/lib/validations/cod'
import { generateOrderNumber } from '@/lib/utils/format'

export async function POST(request: NextRequest) {
  try {
    await ensureV2Seeded(prisma)
    const rawBody = await request.json()
    const parsed = createCodOrderSchema.safeParse(rawBody)

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? 'Données de commande invalides'
      return NextResponse.json({ error: firstIssue }, { status: 400 })
    }

    const data = parsed.data

    const wilaya = await prisma.wilayaTariff.findUnique({
      where: { code: data.wilayaCode },
    })

    if (!wilaya || !wilaya.isActive) {
      return NextResponse.json(
        { error: 'Livraison indisponible pour cette wilaya actuellement.' },
        { status: 400 }
      )
    }

    const productIds = [...new Set(data.items.map((i) => i.productId))]
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: {
        variantGroups: { include: { options: true } },
        packs: { where: { isActive: true } },
      },
    })

    if (products.length !== productIds.length) {
      return NextResponse.json(
        { error: 'Un ou plusieurs produits sont indisponibles.' },
        { status: 400 }
      )
    }

    const computedItems: Array<{
      productId: string
      quantity: number
      unitPrice: number
      totalPrice: number
      selectedVariants: string | null
      packLabel: string | null
      productNameSnapshot: string
    }> = []

    for (const item of data.items) {
      const product = products.find((p) => p.id === item.productId)!
      if (product.stockStatus === 'OUT_OF_STOCK') {
        return NextResponse.json(
          { error: `Le produit "${product.name}" est en rupture de stock.` },
          { status: 400 }
        )
      }

      let variantDelta = 0
      const cleanVariants: Record<string, string> = {}
      if (item.selectedVariants) {
        for (const [groupName, optionLabel] of Object.entries(item.selectedVariants)) {
          const group = product.variantGroups.find((g) => g.name === groupName)
          const option = group?.options.find((o) => o.label === optionLabel)
          if (option) {
            variantDelta += Number(option.priceDelta)
            cleanVariants[groupName] = option.label
          } else if (optionLabel) {
            cleanVariants[groupName] = optionLabel
          }
        }
      }

      let unitPrice = Math.max(0, Number(product.salePrice ?? product.basePrice) + variantDelta)
      let finalQty = item.quantity
      let totalPrice = unitPrice * finalQty
      let packLabel: string | null = null

      if (item.packId) {
        const pack = product.packs.find((pk) => pk.id === item.packId)
        if (!pack) {
          return NextResponse.json({ error: 'Pack sélectionné introuvable.' }, { status: 400 })
        }
        packLabel = `${pack.label} (${pack.quantity} pcs)`
        const packTotal = Number(pack.packPrice) + variantDelta * pack.quantity
        // When selecting a pack, item.quantity represents number of packs ordered (usually 1)
        const packMultiplier = Math.max(1, item.quantity)
        finalQty = pack.quantity * packMultiplier
        totalPrice = Math.max(0, packTotal * packMultiplier)
        unitPrice = Math.round((totalPrice / finalQty) * 100) / 100
      }

      computedItems.push({
        productId: product.id,
        quantity: finalQty,
        unitPrice,
        totalPrice,
        selectedVariants:
          Object.keys(cleanVariants).length > 0 ? JSON.stringify(cleanVariants) : null,
        packLabel,
        productNameSnapshot: product.name,
      })
    }

    const subtotal = computedItems.reduce((sum, i) => sum + i.totalPrice, 0)

    const baseShippingFee =
      data.deliveryType === 'STOP_DESK'
        ? Number(wilaya.stopDeskFee)
        : Number(wilaya.homeDeliveryFee)

    const shippingFee =
      wilaya.freeShippingThreshold !== null && subtotal >= Number(wilaya.freeShippingThreshold)
        ? 0
        : baseShippingFee

    const order = await prisma.$transaction(async (tx) => {
      let discount = 0
      let appliedPromo: string | null = null

      if (data.promoCode && data.promoCode.trim()) {
        const code = data.promoCode.trim().toUpperCase()
        const promo = await tx.promoCode.findUnique({ where: { code } })
        if (!promo || !promo.isActive) {
          throw new Error('PROMO_INVALID:Code promo invalide ou inactif.')
        }
        if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
          throw new Error('PROMO_INVALID:Ce code promo a expiré.')
        }
        if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
          throw new Error('PROMO_INVALID:Ce code promo a atteint sa limite d’utilisations.')
        }
        if (promo.minOrderAmount !== null && subtotal < Number(promo.minOrderAmount)) {
          throw new Error(
            `PROMO_INVALID:Minimum requis de ${Number(promo.minOrderAmount)} DA pour ce code.`
          )
        }

        const val = Number(promo.discountValue)
        discount =
          promo.discountType === 'PERCENT'
            ? Math.round((subtotal * Math.min(100, Math.max(0, val))) / 100)
            : Math.min(subtotal, Math.max(0, val))

        await tx.promoCode.update({
          where: { id: promo.id },
          data: { usedCount: { increment: 1 } },
        })
        appliedPromo = promo.code
      }

      const total = Math.max(0, subtotal + shippingFee - discount)

      let orderNumber = generateOrderNumber()
      for (let attempt = 0; attempt < 4; attempt++) {
        const collision = await tx.order.findUnique({
          where: { orderNumber },
          select: { id: true },
        })
        if (!collision) break
        orderNumber = generateOrderNumber()
      }

      return tx.order.create({
        data: {
          orderNumber,
          userId: null,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          wilayaCode: wilaya.code,
          wilayaName: wilaya.nameFr,
          commune: data.commune,
          addressLine: data.addressLine || (data.deliveryType === 'STOP_DESK' ? 'Stop Desk' : ''),
          deliveryType: data.deliveryType,
          promoCode: appliedPromo,
          source: 'STOREFRONT',
          status: 'PENDING',
          subtotal,
          shippingFee,
          electricityFee: 0,
          discount,
          total,
          notes: data.notes || null,
          items: { create: computedItems },
          statusLogs: {
            create: {
              status: 'PENDING',
              notes: 'Commande COD reçue via la boutique',
            },
          },
        },
        include: { items: true },
      })
    })

    return NextResponse.json(
      {
        data: {
          id: order.id,
          orderNumber: order.orderNumber,
          subtotal: Number(order.subtotal),
          shippingFee: Number(order.shippingFee),
          discount: Number(order.discount),
          total: Number(order.total),
          wilayaName: order.wilayaName,
          deliveryType: order.deliveryType,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('PROMO_INVALID:')) {
      return NextResponse.json(
        { error: error.message.replace('PROMO_INVALID:', '') },
        { status: 400 }
      )
    }
    console.error('[POST /api/orders/cod]', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de la commande' },
      { status: 500 }
    )
  }
}
