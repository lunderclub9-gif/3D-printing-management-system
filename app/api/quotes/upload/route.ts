import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { validate3DModelBuffer } from '@/lib/upload/validate3d'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Aucun fichier 3D fourni.' }, { status: 400 })
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Le fichier dépasse la taille maximale autorisée de 25 Mo.' },
        { status: 400 }
      )
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    const validation = validate3DModelBuffer(file.name, bytes)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const storageFilename = `${randomUUID()}${validation.extension}`
    const supabaseAdmin = getSupabaseAdminClient()

    if (supabaseAdmin) {
      const storagePath = `quotes/${storageFilename}`
      const { error } = await supabaseAdmin.storage
        .from('custom-3d-models')
        .upload(storagePath, bytes, {
          contentType: validation.mimeType,
          upsert: false,
        })

      if (!error) {
        return NextResponse.json(
          {
            data: {
              fileName: file.name,
              fileUrl: `supabase://custom-3d-models/${storagePath}`,
              fileFormat: validation.format,
              fileSizeBytes: validation.sizeBytes,
            },
          },
          { status: 201 }
        )
      }
      console.error(
        '[POST /api/quotes/upload] Supabase upload failed, using local private storage',
        error
      )
    }

    // Store outside public/ so customer 3D models are only served via admin-guarded endpoint
    const privateDir = join(process.cwd(), 'storage', '3d-models')
    await mkdir(privateDir, { recursive: true })
    await writeFile(join(privateDir, storageFilename), bytes)

    return NextResponse.json(
      {
        data: {
          fileName: file.name,
          fileUrl: `local://3d-models/${storageFilename}`,
          fileFormat: validation.format,
          fileSizeBytes: validation.sizeBytes,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/quotes/upload]', error)
    return NextResponse.json({ error: 'Erreur lors de l’envoi du fichier 3D.' }, { status: 500 })
  }
}
