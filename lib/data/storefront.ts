import { prisma } from '@/lib/prisma/client'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'
import { getCommunesForWilaya } from '@/lib/data/algeria-wilayas'

export interface PublicSiteSettings {
  id: string
  announcementText: string
  announcementEnabled: boolean
  heroBadge: string
  heroTitle: string
  heroSubtitle: string
  heroCtaLabel: string
  heroCtaHref: string
  heroImageUrl: string | null
  heroFeaturedProductId: string | null
  compareTitle: string
  compareSubtitle: string
  beforeImageUrl: string | null
  beforeLabel: string
  afterImageUrl: string | null
  afterLabel: string
  whatsappNumber: string
  instagramUrl: string
  tiktokUrl: string
  metaPixelId: string | null
  tiktokPixelId: string | null
}

export interface PublicWilaya {
  id: string
  code: number
  nameFr: string
  nameAr: string | null
  stopDeskFee: number
  homeDeliveryFee: number
  freeShippingThreshold: number | null
  isActive: boolean
  communes: string[]
}

export interface PublicVariantOption {
  id: string
  label: string
  colorHex: string | null
  imageUrl: string | null
  priceDelta: number
  stockStatus: string
  sortOrder: number
}

export interface PublicVariantGroup {
  id: string
  name: string
  type: string
  sortOrder: number
  isRequired: boolean
  options: PublicVariantOption[]
}

export interface PublicProductPack {
  id: string
  label: string
  quantity: number
  packPrice: number
  badge: string | null
  sortOrder: number
}

export interface PublicCrossSellProduct {
  id: string
  slug: string
  name: string
  basePrice: number
  salePrice: number | null
  stockStatus: string
  imageUrl: string | null
  categoryName: string
}

export interface PublicProductSummary {
  id: string
  slug: string
  name: string
  description: string | null
  basePrice: number
  salePrice: number | null
  sku: string
  stockQuantity: number
  stockStatus: string
  badge: string | null
  videoUrl: string | null
  isNewArrival: boolean
  isBestSeller: boolean
  isFeatured: boolean
  createdAt: string
  category: { id: string; name: string; slug: string }
  imageUrl: string | null
  images: Array<{ id: string; url: string; altText: string | null; isPrimary: boolean }>
  rating: number
  reviewCount: number
}

export interface PublicProductDetail extends PublicProductSummary {
  dimensions: string | null
  weight: number | null
  tags: string | null
  variantGroups: PublicVariantGroup[]
  packs: PublicProductPack[]
  crossSells: PublicCrossSellProduct[]
  reviews: Array<{
    id: string
    authorName: string
    wilayaName: string | null
    photoUrl: string | null
    rating: number
    title: string | null
    body: string | null
    createdAt: string
  }>
}

export async function getSiteSettings(): Promise<PublicSiteSettings> {
  await ensureV2Seeded(prisma)
  const s = await prisma.siteSettings.findUnique({ where: { id: 'default' } })
  if (!s) {
    return {
      id: 'default',
      announcementText: 'Livraison 58 Wilayas · Paiement à la livraison (COD)',
      announcementEnabled: true,
      heroBadge: "LUNDER'S 3D STUDIO · ALGÉRIE",
      heroTitle: "LUNDER'S 3D STUDIO",
      heroSubtitle:
        'Décoration gaming, accessoires tech et pièces sur mesure imprimées en 3D haute précision.',
      heroCtaLabel: 'Découvrir la boutique',
      heroCtaHref: '/products',
      heroImageUrl: null,
      heroFeaturedProductId: null,
      compareTitle: 'De votre fichier 3D brut à la pièce finie',
      compareSubtitle:
        'Glissez le curseur pour comparer le prototype brut et la pièce finale imprimée dans notre atelier.',
      beforeImageUrl: null,
      beforeLabel: 'Prototype brut',
      afterImageUrl: null,
      afterLabel: "Finition Studio Lunder's",
      whatsappNumber: '213791542762',
      instagramUrl: 'https://instagram.com/lunders3dstudio',
      tiktokUrl: 'https://tiktok.com/@lunders3dstudio',
      metaPixelId: null,
      tiktokPixelId: null,
    }
  }
  return {
    id: s.id,
    announcementText: s.announcementText,
    announcementEnabled: s.announcementEnabled,
    heroBadge: s.heroBadge,
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    heroCtaLabel: s.heroCtaLabel,
    heroCtaHref: s.heroCtaHref,
    heroImageUrl: s.heroImageUrl,
    heroFeaturedProductId: s.heroFeaturedProductId,
    compareTitle: s.compareTitle,
    compareSubtitle: s.compareSubtitle,
    beforeImageUrl: s.beforeImageUrl,
    beforeLabel: s.beforeLabel,
    afterImageUrl: s.afterImageUrl,
    afterLabel: s.afterLabel,
    whatsappNumber: s.whatsappNumber,
    instagramUrl: s.instagramUrl,
    tiktokUrl: s.tiktokUrl,
    metaPixelId: s.metaPixelId,
    tiktokPixelId: s.tiktokPixelId,
  }
}

export async function getActiveWilayas(): Promise<PublicWilaya[]> {
  await ensureV2Seeded(prisma)
  const rows = await prisma.wilayaTariff.findMany({
    where: { isActive: true },
    orderBy: { code: 'asc' },
  })
  return rows.map((w) => ({
    id: w.id,
    code: w.code,
    nameFr: w.nameFr,
    nameAr: w.nameAr,
    stopDeskFee: Number(w.stopDeskFee),
    homeDeliveryFee: Number(w.homeDeliveryFee),
    freeShippingThreshold: w.freeShippingThreshold != null ? Number(w.freeShippingThreshold) : null,
    isActive: w.isActive,
    communes: getCommunesForWilaya(w.code),
  }))
}

function mapProductSummary(p: {
  id: string
  slug: string
  name: string
  description: string | null
  basePrice: unknown
  salePrice: unknown
  sku: string
  stockQuantity: number
  stockStatus: string
  badge: string | null
  videoUrl: string | null
  isNewArrival: boolean
  isBestSeller: boolean
  isFeatured: boolean
  createdAt: Date
  category: { id: string; name: string; slug: string }
  images: Array<{ id: string; url: string; altText: string | null; isPrimary: boolean }>
  reviews: Array<{ rating: number }>
}): PublicProductSummary {
  const primary = p.images.find((i) => i.isPrimary) ?? p.images[0]
  const rating =
    p.reviews.length > 0 ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : 0
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    basePrice: Number(p.basePrice),
    salePrice: p.salePrice != null ? Number(p.salePrice) : null,
    sku: p.sku,
    stockQuantity: p.stockQuantity,
    stockStatus: p.stockStatus,
    badge: p.badge,
    videoUrl: p.videoUrl,
    isNewArrival: p.isNewArrival,
    isBestSeller: p.isBestSeller,
    isFeatured: p.isFeatured,
    createdAt: p.createdAt.toISOString(),
    category: p.category,
    imageUrl: primary?.url ?? null,
    images: p.images,
    rating,
    reviewCount: p.reviews.length,
  }
}

export async function getStorefrontProducts(opts?: {
  category?: string
  sort?: string
  q?: string
  onlyNew?: boolean
  onlyBestSeller?: boolean
  take?: number
}): Promise<PublicProductSummary[]> {
  await ensureV2Seeded(prisma)
  const sort = opts?.sort ?? 'newest'
  const q = opts?.q?.trim()
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(opts?.category && opts.category !== 'all' ? { category: { slug: opts.category } } : {}),
      ...(opts?.onlyNew ? { OR: [{ isNewArrival: true }, { badge: 'NEW' }] } : {}),
      ...(opts?.onlyBestSeller
        ? { OR: [{ isBestSeller: true }, { badge: 'BEST_SELLER' }, { isFeatured: true }] }
        : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { description: { contains: q } },
              { sku: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      reviews: { where: { isApproved: true }, select: { rating: true } },
    },
    orderBy:
      sort === 'price-asc'
        ? { basePrice: 'asc' }
        : sort === 'price-desc'
          ? { basePrice: 'desc' }
          : sort === 'featured'
            ? [{ isBestSeller: 'desc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }]
            : { createdAt: 'desc' },
    ...(opts?.take ? { take: opts.take } : {}),
  })

  return rows.map(mapProductSummary)
}

export async function getStorefrontProductBySlug(
  slug: string
): Promise<PublicProductDetail | null> {
  await ensureV2Seeded(prisma)
  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      variantGroups: {
        orderBy: { sortOrder: 'asc' },
        include: {
          options: { orderBy: { sortOrder: 'asc' } },
        },
      },
      packs: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      },
      crossSells: {
        orderBy: { sortOrder: 'asc' },
        include: {
          relatedProduct: {
            include: {
              category: { select: { name: true } },
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
            },
          },
        },
      },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true } } },
      },
    },
  })

  if (!p) return null

  const summary = mapProductSummary({
    ...p,
    reviews: p.reviews.map((r) => ({ rating: r.rating })),
  })

  return {
    ...summary,
    dimensions: p.dimensions,
    weight: p.weight,
    tags: p.tags,
    variantGroups: p.variantGroups.map((g) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      sortOrder: g.sortOrder,
      isRequired: g.isRequired,
      options: g.options.map((o) => ({
        id: o.id,
        label: o.label,
        colorHex: o.colorHex,
        imageUrl: o.imageUrl,
        priceDelta: Number(o.priceDelta),
        stockStatus: o.stockStatus,
        sortOrder: o.sortOrder,
      })),
    })),
    packs: p.packs.map((pk) => ({
      id: pk.id,
      label: pk.label,
      quantity: pk.quantity,
      packPrice: Number(pk.packPrice),
      badge: pk.badge,
      sortOrder: pk.sortOrder,
    })),
    crossSells: p.crossSells
      .filter((cs) => cs.relatedProduct.isActive)
      .map((cs) => ({
        id: cs.relatedProduct.id,
        slug: cs.relatedProduct.slug,
        name: cs.relatedProduct.name,
        basePrice: Number(cs.relatedProduct.basePrice),
        salePrice: cs.relatedProduct.salePrice != null ? Number(cs.relatedProduct.salePrice) : null,
        stockStatus: cs.relatedProduct.stockStatus,
        imageUrl: cs.relatedProduct.images[0]?.url ?? null,
        categoryName: cs.relatedProduct.category.name,
      })),
    reviews: p.reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName || r.user?.name || 'Client vérifié',
      wilayaName: r.wilayaName,
      photoUrl: r.photoUrl,
      rating: r.rating,
      title: r.title,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
    })),
  }
}

export async function getHomepageData() {
  await ensureV2Seeded(prisma)
  const [settings, categories, allProducts, reviews, faqs] = await Promise.all([
    getSiteSettings(),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    }),
    getStorefrontProducts({ sort: 'newest' }),
    prisma.review.findMany({
      where: { isApproved: true },
      orderBy: [{ isFeaturedHome: 'desc' }, { createdAt: 'desc' }],
      take: 8,
      include: { user: { select: { name: true } } },
    }),
    prisma.faq.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
  ])

  const heroProduct = settings.heroFeaturedProductId
    ? (allProducts.find((p) => p.id === settings.heroFeaturedProductId) ?? allProducts[0] ?? null)
    : (allProducts[0] ?? null)

  const bestSellers = allProducts
    .filter((p) => p.isBestSeller || p.badge === 'BEST_SELLER' || p.isFeatured)
    .slice(0, 8)
  const newArrivals = allProducts.filter((p) => p.isNewArrival || p.badge === 'NEW').slice(0, 8)

  return {
    settings,
    categories,
    heroProduct,
    newArrivals: newArrivals.length > 0 ? newArrivals : allProducts.slice(0, 4),
    bestSellers: bestSellers.length > 0 ? bestSellers : allProducts.slice(0, 4),
    allProducts: allProducts.slice(0, 8),
    reviews: reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName || r.user?.name || 'Client vérifié',
      wilayaName: r.wilayaName,
      photoUrl: r.photoUrl,
      rating: r.rating,
      title: r.title,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
    })),
    faqs: faqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    })),
  }
}
