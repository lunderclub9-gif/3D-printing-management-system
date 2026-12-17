import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const idsParam = searchParams.get('ids') ?? ''
    const productIds = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    let recommendations: Array<{
      id: string
      slug: string
      name: string
      basePrice: number
      salePrice: number | null
      imageUrl: string | null
      categoryName: string
    }> = []

    if (productIds.length > 0) {
      const links = await prisma.productCrossSell.findMany({
        where: {
          productId: { in: productIds },
          relatedProductId: { notIn: productIds },
          relatedProduct: { isActive: true, stockStatus: { not: 'OUT_OF_STOCK' } },
        },
        include: {
          relatedProduct: {
            include: {
              category: { select: { name: true } },
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
            },
          },
        },
        orderBy: { sortOrder: 'asc' },
        take: 6,
      })

      const seen = new Set<string>()
      for (const link of links) {
        const rp = link.relatedProduct
        if (seen.has(rp.id)) continue
        seen.add(rp.id)
        recommendations.push({
          id: rp.id,
          slug: rp.slug,
          name: rp.name,
          basePrice: Number(rp.basePrice),
          salePrice: rp.salePrice != null ? Number(rp.salePrice) : null,
          imageUrl: rp.images[0]?.url ?? null,
          categoryName: rp.category.name,
        })
      }
    }

    if (recommendations.length === 0) {
      const fallback = await prisma.product.findMany({
        where: {
          isActive: true,
          stockStatus: { not: 'OUT_OF_STOCK' },
          ...(productIds.length > 0 ? { id: { notIn: productIds } } : {}),
        },
        include: {
          category: { select: { name: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        },
        orderBy: [{ isBestSeller: 'desc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 4,
      })
      recommendations = fallback.map((rp) => ({
        id: rp.id,
        slug: rp.slug,
        name: rp.name,
        basePrice: Number(rp.basePrice),
        salePrice: rp.salePrice != null ? Number(rp.salePrice) : null,
        imageUrl: rp.images[0]?.url ?? null,
        categoryName: rp.category.name,
      }))
    }

    return NextResponse.json({ data: recommendations })
  } catch (error) {
    console.error('[GET /api/cross-sells]', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
