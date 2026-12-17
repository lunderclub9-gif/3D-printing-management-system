import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { join, basename } from 'node:path'
import { prisma } from '@/lib/prisma/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'

type Params = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const { id } = await params
    const quote = await prisma.customQuote.findUnique({ where: { id } })
    if (!quote) {
      return NextResponse.json({ error: 'Devis introuvable' }, { status: 404 })
    }

    const download = request.nextUrl.searchParams.get('download') === '1'
    const safeDownloadName = basename(quote.fileName).replace(/["\r\n]/g, '_')
    let fileBuffer: Buffer | null = null

    if (quote.fileUrl.startsWith('supabase://')) {
      const rest = quote.fileUrl.replace('supabase://', '')
      const slashIdx = rest.indexOf('/')
      const bucket = slashIdx > 0 ? rest.slice(0, slashIdx) : 'custom-3d-models'
      const objectPath = slashIdx > 0 ? rest.slice(slashIdx + 1) : rest

      const client = getSupabaseAdminClient()
      if (!client) {
        return NextResponse.json({ error: 'Supabase Storage non configuré' }, { status: 500 })
      }
      const { data, error } = await client.storage.from(bucket).download(objectPath)
      if (error || !data) {
        return NextResponse.json(
          { error: 'Fichier introuvable sur Supabase Storage' },
          { status: 404 }
        )
      }
      fileBuffer = Buffer.from(await data.arrayBuffer())
    } else if (quote.fileUrl.startsWith('local://3d-models/')) {
      const fileOnly = basename(quote.fileUrl.replace('local://3d-models/', ''))
      const fullPath = join(process.cwd(), 'storage', '3d-models', fileOnly)
      fileBuffer = await readFile(fullPath)
    } else {
      return NextResponse.json({ error: 'Emplacement fichier invalide' }, { status: 400 })
    }

    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${safeDownloadName}"`,
        'Cache-Control': 'private, max-age=300',
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/quotes/[id]/file]', error)
    return NextResponse.json({ error: 'Impossible de lire le fichier 3D' }, { status: 500 })
  }
}
