import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const quotes = await prisma.customQuote.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    return NextResponse.json({
      data: quotes.map((q) => ({
        ...q,
        estimatedPrice: q.estimatedPrice !== null ? Number(q.estimatedPrice) : null,
        quotedPrice: q.quotedPrice !== null ? Number(q.quotedPrice) : null,
        createdAt: q.createdAt.toISOString(),
        updatedAt: q.updatedAt.toISOString(),
      })),
    })
  } catch (error) {
    console.error('[GET /api/admin/quotes]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
