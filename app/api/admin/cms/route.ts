import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    await ensureV2Seeded(prisma)
    const [siteSettings, faqs, reviews] = await Promise.all([
      prisma.siteSettings.findUnique({ where: { id: 'default' } }),
      prisma.faq.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.review.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { id: true, name: true } },
          user: { select: { name: true } },
        },
      }),
    ])

    return NextResponse.json({
      data: {
        siteSettings,
        faqs,
        reviews: reviews.map((r) => ({
          id: r.id,
          productId: r.productId,
          productName: r.product?.name ?? null,
          authorName: r.authorName || r.user?.name || 'Client',
          wilayaName: r.wilayaName,
          photoUrl: r.photoUrl,
          rating: r.rating,
          title: r.title,
          body: r.body,
          isApproved: r.isApproved,
          isFeaturedHome: r.isFeaturedHome,
          createdAt: r.createdAt.toISOString(),
        })),
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/cms]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    await ensureV2Seeded(prisma)
    const body = await request.json()
    const { action, payload } = body as { action: string; payload: Record<string, unknown> }

    if (action === 'updateSettings') {
      const updated = await prisma.siteSettings.upsert({
        where: { id: 'default' },
        create: { id: 'default' },
        update: {
          ...(payload.announcementText !== undefined && {
            announcementText: String(payload.announcementText),
          }),
          ...(payload.announcementEnabled !== undefined && {
            announcementEnabled: Boolean(payload.announcementEnabled),
          }),
          ...(payload.heroBadge !== undefined && { heroBadge: String(payload.heroBadge) }),
          ...(payload.heroTitle !== undefined && { heroTitle: String(payload.heroTitle) }),
          ...(payload.heroSubtitle !== undefined && { heroSubtitle: String(payload.heroSubtitle) }),
          ...(payload.heroCtaLabel !== undefined && { heroCtaLabel: String(payload.heroCtaLabel) }),
          ...(payload.heroCtaHref !== undefined && { heroCtaHref: String(payload.heroCtaHref) }),
          ...(payload.heroImageUrl !== undefined && {
            heroImageUrl: payload.heroImageUrl ? String(payload.heroImageUrl) : null,
          }),
          ...(payload.heroFeaturedProductId !== undefined && {
            heroFeaturedProductId: payload.heroFeaturedProductId
              ? String(payload.heroFeaturedProductId)
              : null,
          }),
          ...(payload.compareTitle !== undefined && { compareTitle: String(payload.compareTitle) }),
          ...(payload.compareSubtitle !== undefined && {
            compareSubtitle: String(payload.compareSubtitle),
          }),
          ...(payload.beforeImageUrl !== undefined && {
            beforeImageUrl: payload.beforeImageUrl ? String(payload.beforeImageUrl) : null,
          }),
          ...(payload.beforeLabel !== undefined && { beforeLabel: String(payload.beforeLabel) }),
          ...(payload.afterImageUrl !== undefined && {
            afterImageUrl: payload.afterImageUrl ? String(payload.afterImageUrl) : null,
          }),
          ...(payload.afterLabel !== undefined && { afterLabel: String(payload.afterLabel) }),
          ...(payload.whatsappNumber !== undefined && {
            whatsappNumber: String(payload.whatsappNumber).replace(/[^\d+]/g, ''),
          }),
          ...(payload.instagramUrl !== undefined && { instagramUrl: String(payload.instagramUrl) }),
          ...(payload.tiktokUrl !== undefined && { tiktokUrl: String(payload.tiktokUrl) }),
          ...(payload.metaPixelId !== undefined && {
            metaPixelId: payload.metaPixelId ? String(payload.metaPixelId).trim() : null,
          }),
          ...(payload.tiktokPixelId !== undefined && {
            tiktokPixelId: payload.tiktokPixelId ? String(payload.tiktokPixelId).trim() : null,
          }),
        },
      })
      revalidatePath('/')
      revalidatePath('/products')
      return NextResponse.json({ data: updated })
    }

    if (action === 'createFaq') {
      const faq = await prisma.faq.create({
        data: {
          question: String(payload.question ?? ''),
          answer: String(payload.answer ?? ''),
          sortOrder: Number(payload.sortOrder ?? 0),
          isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
        },
      })
      revalidatePath('/')
      return NextResponse.json({ data: faq }, { status: 201 })
    }

    if (action === 'updateFaq') {
      const faq = await prisma.faq.update({
        where: { id: String(payload.id) },
        data: {
          ...(payload.question !== undefined && { question: String(payload.question) }),
          ...(payload.answer !== undefined && { answer: String(payload.answer) }),
          ...(payload.sortOrder !== undefined && { sortOrder: Number(payload.sortOrder) }),
          ...(payload.isActive !== undefined && { isActive: Boolean(payload.isActive) }),
        },
      })
      revalidatePath('/')
      return NextResponse.json({ data: faq })
    }

    if (action === 'deleteFaq') {
      await prisma.faq.delete({ where: { id: String(payload.id) } })
      revalidatePath('/')
      return NextResponse.json({ success: true })
    }

    if (action === 'createReview') {
      const review = await prisma.review.create({
        data: {
          productId: payload.productId ? String(payload.productId) : null,
          authorName: String(payload.authorName ?? 'Client vérifié'),
          wilayaName: payload.wilayaName ? String(payload.wilayaName) : null,
          photoUrl: payload.photoUrl ? String(payload.photoUrl) : null,
          rating: Math.min(5, Math.max(1, Number(payload.rating ?? 5))),
          title: payload.title ? String(payload.title) : null,
          body: payload.body ? String(payload.body) : null,
          isApproved: payload.isApproved !== undefined ? Boolean(payload.isApproved) : true,
          isFeaturedHome:
            payload.isFeaturedHome !== undefined ? Boolean(payload.isFeaturedHome) : true,
        },
      })
      revalidatePath('/')
      return NextResponse.json({ data: review }, { status: 201 })
    }

    if (action === 'updateReview') {
      const review = await prisma.review.update({
        where: { id: String(payload.id) },
        data: {
          ...(payload.isApproved !== undefined && { isApproved: Boolean(payload.isApproved) }),
          ...(payload.isFeaturedHome !== undefined && {
            isFeaturedHome: Boolean(payload.isFeaturedHome),
          }),
          ...(payload.authorName !== undefined && { authorName: String(payload.authorName) }),
          ...(payload.wilayaName !== undefined && {
            wilayaName: payload.wilayaName ? String(payload.wilayaName) : null,
          }),
          ...(payload.photoUrl !== undefined && {
            photoUrl: payload.photoUrl ? String(payload.photoUrl) : null,
          }),
          ...(payload.rating !== undefined && { rating: Number(payload.rating) }),
          ...(payload.title !== undefined && {
            title: payload.title ? String(payload.title) : null,
          }),
          ...(payload.body !== undefined && { body: payload.body ? String(payload.body) : null }),
        },
      })
      revalidatePath('/')
      return NextResponse.json({ data: review })
    }

    if (action === 'deleteReview') {
      await prisma.review.delete({ where: { id: String(payload.id) } })
      revalidatePath('/')
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Action CMS inconnue' }, { status: 400 })
  } catch (error) {
    console.error('[PATCH /api/admin/cms]', error)
    return NextResponse.json({ error: 'Erreur CMS' }, { status: 500 })
  }
}
