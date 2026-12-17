import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const now = new Date()
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const start7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const start30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const [orders, orderItems, quotesCount] = await Promise.all([
      prisma.order.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          status: true,
          total: true,
          wilayaName: true,
          wilayaCode: true,
          createdAt: true,
        },
      }),
      prisma.orderItem.findMany({
        where: { order: { deletedAt: null, status: { notIn: ['CANCELLED', 'RETURNED'] } } },
        select: {
          productId: true,
          quantity: true,
          totalPrice: true,
          productNameSnapshot: true,
          product: { select: { name: true, sku: true } },
        },
      }),
      prisma.customQuote.count({ where: { status: 'NEW' } }),
    ])

    const validOrders = orders.filter((o) => !['CANCELLED', 'RETURNED'].includes(o.status))
    const revToday = validOrders
      .filter((o) => o.createdAt >= startToday)
      .reduce((s, o) => s + Number(o.total), 0)
    const rev7d = validOrders
      .filter((o) => o.createdAt >= start7d)
      .reduce((s, o) => s + Number(o.total), 0)
    const rev30d = validOrders
      .filter((o) => o.createdAt >= start30d)
      .reduce((s, o) => s + Number(o.total), 0)

    const pendingCount = orders.filter((o) => o.status === 'PENDING').length
    const printingCount = orders.filter((o) =>
      ['IN_PRINT_QUEUE', 'PRINTING', 'PRINTED', 'QUALITY_CHECK'].includes(o.status)
    ).length
    const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length
    const returnedCount = orders.filter((o) => o.status === 'RETURNED').length
    const resolvedOutcomes = deliveredCount + returnedCount
    const deliveryRate =
      resolvedOutcomes > 0 ? Math.round((deliveredCount / resolvedOutcomes) * 100) : 100
    const returnRate =
      resolvedOutcomes > 0 ? Math.round((returnedCount / resolvedOutcomes) * 100) : 0

    // Top products
    const productMap = new Map<
      string,
      { name: string; sku: string; qty: number; revenue: number }
    >()
    for (const item of orderItems) {
      const prev = productMap.get(item.productId) ?? {
        name: item.productNameSnapshot || item.product.name,
        sku: item.product.sku,
        qty: 0,
        revenue: 0,
      }
      prev.qty += item.quantity
      prev.revenue += Number(item.totalPrice)
      productMap.set(item.productId, prev)
    }
    const topProducts = [...productMap.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6)

    // Top wilayas
    const wilayaMap = new Map<string, { name: string; count: number; revenue: number }>()
    for (const o of validOrders) {
      if (!o.wilayaName) continue
      const key = `${o.wilayaCode ?? 0}-${o.wilayaName}`
      const prev = wilayaMap.get(key) ?? { name: o.wilayaName, count: 0, revenue: 0 }
      prev.count += 1
      prev.revenue += Number(o.total)
      wilayaMap.set(key, prev)
    }
    const topWilayas = [...wilayaMap.values()].sort((a, b) => b.count - a.count).slice(0, 6)

    return NextResponse.json({
      data: {
        kpis: {
          revToday,
          rev7d,
          rev30d,
          pendingCount,
          printingCount,
          deliveredCount,
          returnedCount,
          deliveryRate,
          returnRate,
          newQuotesCount: quotesCount,
          totalOrders: orders.length,
        },
        topProducts,
        topWilayas,
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/overview]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
