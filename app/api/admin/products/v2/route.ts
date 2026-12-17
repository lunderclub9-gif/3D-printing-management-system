import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { slugify } from '@/lib/utils/format'
import { generateNextSku } from '@/lib/prisma/sku'

interface VariantOptionInput {
  label: string
  colorHex?: string | null
  imageUrl?: string | null
  priceDelta?: number
  stockStatus?: string
}

interface VariantGroupInput {
  name: string
  type?: string
  isRequired?: boolean
  options: VariantOptionInput[]
}

interface PackInput {
  label: string
  quantity: number
  packPrice: number
  badge?: string | null
  isActive?: boolean
}

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          variantGroups: {
            orderBy: { sortOrder: 'asc' },
            include: { options: { orderBy: { sortOrder: 'asc' } } },
          },
          packs: { orderBy: { sortOrder: 'asc' } },
          crossSells: { orderBy: { sortOrder: 'asc' } },
          _count: { select: { orderItems: true, reviews: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
    ])

    return NextResponse.json({
      data: {
        categories,
        products: products.map((p) => ({
          ...p,
          basePrice: Number(p.basePrice),
          salePrice: p.salePrice !== null ? Number(p.salePrice) : null,
          variantGroups: p.variantGroups.map((g) => ({
            ...g,
            options: g.options.map((o) => ({
              ...o,
              priceDelta: Number(o.priceDelta),
            })),
          })),
          packs: p.packs.map((pk) => ({
            ...pk,
            packPrice: Number(pk.packPrice),
          })),
          crossSellIds: p.crossSells.map((cs) => cs.relatedProductId),
        })),
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/products/v2]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const body = await request.json()
    const {
      name,
      description,
      categoryId,
      basePrice,
      salePrice,
      sku: skuInput,
      stockQuantity,
      stockStatus,
      badge,
      videoUrl,
      isNewArrival,
      isBestSeller,
      isFeatured,
      isActive,
      images,
      variantGroups,
      packs,
      crossSellIds,
    } = body as {
      name: string
      description?: string
      categoryId: string
      basePrice: number
      salePrice?: number | null
      sku?: string
      stockQuantity?: number
      stockStatus?: string
      badge?: string | null
      videoUrl?: string | null
      isNewArrival?: boolean
      isBestSeller?: boolean
      isFeatured?: boolean
      isActive?: boolean
      images?: Array<{ url: string; altText?: string }>
      variantGroups?: VariantGroupInput[]
      packs?: PackInput[]
      crossSellIds?: string[]
    }

    if (!name?.trim() || !categoryId || !basePrice) {
      return NextResponse.json({ error: 'Nom, catégorie et prix de base requis.' }, { status: 400 })
    }

    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return NextResponse.json({ error: 'Catégorie introuvable.' }, { status: 400 })
    }

    let slug = slugify(name)
    const slugExists = await prisma.product.findUnique({ where: { slug }, select: { id: true } })
    if (slugExists) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    }

    const resolvedSku =
      skuInput?.trim() || (await generateNextSku(prisma, categoryId, category.name))

    const created = await prisma.product.create({
      data: {
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        categoryId,
        basePrice: Number(basePrice),
        salePrice: salePrice ? Number(salePrice) : null,
        sku: resolvedSku,
        stockQuantity: Number(stockQuantity ?? 20),
        stockStatus: stockStatus || 'IN_STOCK',
        badge: badge || null,
        videoUrl: videoUrl?.trim() || null,
        isNewArrival: Boolean(isNewArrival),
        isBestSeller: Boolean(isBestSeller),
        isFeatured: Boolean(isFeatured),
        isActive: isActive ?? true,
        images: images?.length
          ? {
              create: images
                .filter((img) => img.url?.trim())
                .map((img, idx) => ({
                  url: img.url.trim(),
                  altText: img.altText || name.trim(),
                  sortOrder: idx,
                  isPrimary: idx === 0,
                })),
            }
          : undefined,
        variantGroups: variantGroups?.length
          ? {
              create: variantGroups
                .filter((g) => g.name?.trim() && g.options?.length > 0)
                .map((g, gIdx) => ({
                  name: g.name.trim(),
                  type: g.type || 'SELECT',
                  isRequired: g.isRequired ?? true,
                  sortOrder: gIdx,
                  options: {
                    create: g.options
                      .filter((o) => o.label?.trim())
                      .map((o, oIdx) => ({
                        label: o.label.trim(),
                        colorHex: o.colorHex || null,
                        imageUrl: o.imageUrl || null,
                        priceDelta: Number(o.priceDelta ?? 0),
                        stockStatus: o.stockStatus || 'IN_STOCK',
                        sortOrder: oIdx,
                      })),
                  },
                })),
            }
          : undefined,
        packs: packs?.length
          ? {
              create: packs
                .filter((pk) => pk.label?.trim() && Number(pk.quantity) > 0)
                .map((pk, idx) => ({
                  label: pk.label.trim(),
                  quantity: Number(pk.quantity),
                  packPrice: Number(pk.packPrice),
                  badge: pk.badge || null,
                  isActive: pk.isActive ?? true,
                  sortOrder: idx,
                })),
            }
          : undefined,
        crossSells: crossSellIds?.length
          ? {
              create: crossSellIds.map((relatedId, idx) => ({
                relatedProductId: relatedId,
                sortOrder: idx,
              })),
            }
          : undefined,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: true,
        variantGroups: { include: { options: true } },
        packs: true,
        crossSells: true,
      },
    })

    revalidateTag('products', { expire: 0 })
    revalidatePath('/')
    revalidatePath('/products')

    return NextResponse.json({ data: created }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/products/v2]', error)
    return NextResponse.json({ error: 'Erreur lors de la création du produit' }, { status: 500 })
  }
}
