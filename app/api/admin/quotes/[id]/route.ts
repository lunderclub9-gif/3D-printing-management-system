import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Params = { params: Promise<{ id: string }> }

const QUOTE_STATUSES = ['NEW', 'QUOTED', 'ACCEPTED', 'PRINTING', 'COMPLETED', 'CANCELLED']

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const body = await request.json()
    const { status, quotedPrice, adminNotes } = body as {
      status?: string
      quotedPrice?: number | null
      adminNotes?: string | null
    }

    if (status && !QUOTE_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Statut de devis invalide' }, { status: 400 })
    }

    const updated = await prisma.customQuote.update({
      where: { id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(quotedPrice !== undefined
          ? { quotedPrice: quotedPrice === null ? null : Number(quotedPrice) }
          : {}),
        ...(adminNotes !== undefined ? { adminNotes: adminNotes || null } : {}),
      },
    })

    return NextResponse.json({
      data: {
        ...updated,
        estimatedPrice: updated.estimatedPrice !== null ? Number(updated.estimatedPrice) : null,
        quotedPrice: updated.quotedPrice !== null ? Number(updated.quotedPrice) : null,
      },
    })
  } catch (error) {
    console.error('[PATCH /api/admin/quotes/[id]]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
