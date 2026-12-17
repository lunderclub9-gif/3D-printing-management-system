import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { ensureV2Seeded } from '@/lib/prisma/seed-v2'
import { createCustomQuoteSchema } from '@/lib/validations/cod'
import { generateQuoteCode } from '@/lib/utils/format'

export async function POST(request: NextRequest) {
  try {
    await ensureV2Seeded(prisma)
    const raw = await request.json()
    const parsed = createCustomQuoteSchema.safeParse(raw)

    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'Données du devis invalides'
      return NextResponse.json({ error: msg }, { status: 400 })
    }

    const d = parsed.data
    const wilaya = d.wilayaCode
      ? await prisma.wilayaTariff.findUnique({ where: { code: d.wilayaCode } })
      : null

    let quoteCode = generateQuoteCode()
    for (let i = 0; i < 4; i++) {
      const exists = await prisma.customQuote.findUnique({
        where: { quoteCode },
        select: { id: true },
      })
      if (!exists) break
      quoteCode = generateQuoteCode()
    }

    const quote = await prisma.customQuote.create({
      data: {
        quoteCode,
        customerName: d.customerName,
        customerPhone: d.customerPhone,
        wilayaCode: d.wilayaCode ?? null,
        wilayaName: wilaya?.nameFr ?? null,
        commune: d.commune ?? null,
        fileName: d.fileName,
        fileUrl: d.fileUrl,
        fileFormat: d.fileFormat,
        fileSizeBytes: d.fileSizeBytes,
        material: d.material,
        color: d.color,
        infillPercent: d.infillPercent,
        finish: d.finish,
        dimensionsNotes: d.dimensionsNotes ?? null,
        estimatedPrice: d.estimatedPrice ?? null,
        status: 'NEW',
      },
    })

    return NextResponse.json(
      {
        data: {
          id: quote.id,
          quoteCode: quote.quoteCode,
          status: quote.status,
          estimatedPrice: quote.estimatedPrice ? Number(quote.estimatedPrice) : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/quotes]', error)
    return NextResponse.json({ error: 'Erreur lors de la création du devis.' }, { status: 500 })
  }
}
