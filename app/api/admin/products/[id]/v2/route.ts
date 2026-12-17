import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { slugify } from '@/lib/utils/format'
import { generateNextSku } from '@/lib/prisma/sku'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const body = await request.json()
    const {
      name,
      description,
      categoryId,
      basePrice,
      salePrice,
      sku,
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
      name?: string
      description?: string | null
      categoryId?: string
      basePrice?: number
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
      variantGroups?: Array<{
        name: string
        type?: string
        isRequired?: boolean
        options: Array<{
          label: string
          colorHex?: string | null
          imageUrl?: string | null
          priceDelta?: number
          stockStatus?: string
        }>
      }>
      packs?: Array<{
        label: string
        quantity: number
        packPrice: number
        badge?: string | null
        isActive?: boolean
      }>
      crossSellIds?: string[]
    }

    const existing = await prisma.product.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
    }

    let nextSlug: string | undefined
    if (name !== undefined && name.trim() !== existing.name) {
      const candidate = slugify(name.trim())
      const conflict = await prisma.product.findFirst({
        where: { slug: candidate, id: { not: id } },
        select: { id: true },
      })
      nextSlug = conflict ? `${candidate}-${id.slice(-4)}` : candidate
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } })
        const validImages = images.filter((img) => img.url?.trim())
        if (validImages.length > 0) {
          await tx.productImage.createMany({
            data: validImages.map((img, idx) => ({
              productId: id,
              url: img.url.trim(),
              altText: img.altText || name || existing.name,
              sortOrder: idx,
              isPrimary: idx === 0,
            })),
          })
        }
      }

      if (variantGroups !== undefined) {
        await tx.productVariantGroup.deleteMany({ where: { productId: id } })
        for (let gIdx = 0; gIdx < variantGroups.length; gIdx++) {
          const g = variantGroups[gIdx]
          if (!g.name?.trim()) continue
          await tx.productVariantGroup.create({
            data: {
              productId: id,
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
            },
          })
        }
      }

      if (packs !== undefined) {
        await tx.productPack.deleteMany({ where: { productId: id } })
        const validPacks = packs.filter((pk) => pk.label?.trim() && Number(pk.quantity) > 0)
        if (validPacks.length > 0) {
          await tx.productPack.createMany({
            data: validPacks.map((pk, idx) => ({
              productId: id,
              label: pk.label.trim(),
              quantity: Number(pk.quantity),
              packPrice: Number(pk.packPrice),
              badge: pk.badge || null,
              isActive: pk.isActive ?? true,
              sortOrder: idx,
            })),
          })
        }
      }

      if (crossSellIds !== undefined) {
        await tx.productCrossSell.deleteMany({ where: { productId: id } })
        const uniqueTargets = [...new Set(crossSellIds.filter((tid) => tid && tid !== id))]
        if (uniqueTargets.length > 0) {
          await tx.productCrossSell.createMany({
            data: uniqueTargets.map((relatedProductId, idx) => ({
              productId: id,
              relatedProductId,
              sortOrder: idx,
            })),
          })
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(name !== undefined && { name: name.trim() }),
          ...(nextSlug !== undefined && { slug: nextSlug }),
          ...(description !== undefined && { description: description?.trim() || null }),
          ...(categoryId !== undefined && { categoryId }),
          ...(basePrice !== undefined && { basePrice: Number(basePrice) }),
          ...(salePrice !== undefined && { salePrice: salePrice ? Number(salePrice) : null }),
          ...(sku !== undefined && { sku: sku.trim() }),
          ...(stockQuantity !== undefined && { stockQuantity: Number(stockQuantity) }),
          ...(stockStatus !== undefined && { stockStatus }),
          ...(badge !== undefined && { badge: badge || null }),
          ...(videoUrl !== undefined && { videoUrl: videoUrl?.trim() || null }),
          ...(isNewArrival !== undefined && { isNewArrival }),
          ...(isBestSeller !== undefined && { isBestSeller }),
          ...(isFeatured !== undefined && { isFeatured }),
          ...(isActive !== undefined && { isActive }),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          variantGroups: {
            include: { options: { orderBy: { sortOrder: 'asc' } } },
            orderBy: { sortOrder: 'asc' },
          },
          packs: { orderBy: { sortOrder: 'asc' } },
          crossSells: { orderBy: { sortOrder: 'asc' } },
        },
      })
    })

    revalidateTag('products', { expire: 0 })
    revalidatePath('/')
    revalidatePath('/products')
    revalidatePath(`/products/${updated.slug}`)

    return NextResponse.json({ data: updated })
  } catch (error) {
    console.error('[PATCH /api/admin/products/[id]/v2]', error)
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 })
  }
}

export async function POST(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  // Duplicate product
  try {
    const { id } = await params
    const source = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: true,
        variantGroups: { include: { options: true } },
        packs: true,
        crossSells: true,
      },
    })
    if (!source) {
      return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
    }

    const copyName = `${source.name} (Copie)`
    const copySlug = `${slugify(copyName)}-${Date.now().toString(36).slice(-4)}`
    const copySku = await generateNextSku(prisma, source.categoryId, source.category.name)

    const duplicated = await prisma.product.create({
      data: {
        name: copyName,
        slug: copySlug,
        description: source.description,
        categoryId: source.categoryId,
        basePrice: source.basePrice,
        salePrice: source.salePrice,
        sku: copySku,
        stockQuantity: source.stockQuantity,
        stockStatus: source.stockStatus,
        badge: source.badge,
        videoUrl: source.videoUrl,
        isNewArrival: source.isNewArrival,
        isBestSeller: source.isBestSeller,
        isFeatured: false,
        isActive: false,
        images: {
          create: source.images.map((img) => ({
            url: img.url,
            altText: img.altText,
            sortOrder: img.sortOrder,
            isPrimary: img.isPrimary,
          })),
        },
        variantGroups: {
          create: source.variantGroups.map((g) => ({
            name: g.name,
            type: g.type,
            sortOrder: g.sortOrder,
            isRequired: g.isRequired,
            options: {
              create: g.options.map((o) => ({
                label: o.label,
                colorHex: o.colorHex,
                imageUrl: o.imageUrl,
                priceDelta: o.priceDelta,
                stockStatus: o.stockStatus,
                sortOrder: o.sortOrder,
              })),
            },
          })),
        },
        packs: {
          create: source.packs.map((pk) => ({
            label: pk.label,
            quantity: pk.quantity,
            packPrice: pk.packPrice,
            badge: pk.badge,
            sortOrder: pk.sortOrder,
            isActive: pk.isActive,
          })),
        },
      },
    })

    revalidateTag('products', { expire: 0 })
    return NextResponse.json({ data: duplicated }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/products/[id]/v2]', error)
    return NextResponse.json({ error: 'Erreur lors de la duplication' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const orderCount = await prisma.orderItem.count({ where: { productId: id } })
    if (orderCount > 0) {
      // Preserve order history by soft-deactivating when referenced by past orders
      await prisma.product.update({ where: { id }, data: { isActive: false } })
    } else {
      await prisma.product.delete({ where: { id } })
    }
    revalidateTag('products', { expire: 0 })
    revalidatePath('/')
    revalidatePath('/products')
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[DELETE /api/admin/products/[id]/v2]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
