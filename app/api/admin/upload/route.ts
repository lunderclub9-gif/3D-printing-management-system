import { NextResponse } from 'next/server'
import { mkdir, writeFile } from 'fs/promises'
import { join, extname } from 'path'
import { randomUUID } from 'crypto'
import { getSettings } from '@/lib/settings'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import type { NextRequest } from 'next/server'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm']
const MAX_IMAGE_SIZE = 8 * 1024 * 1024 // 8MB
const MAX_VIDEO_SIZE = 25 * 1024 * 1024 // 25MB
const ALLOWED_FOLDERS = ['products', 'orders', 'videos', 'reviews', 'cms'] as const

async function saveLocally(folder: string, filename: string, bytes: Buffer): Promise<string> {
  const uploadDir = join(process.cwd(), 'public', 'uploads', folder)
  await mkdir(uploadDir, { recursive: true })
  await writeFile(join(uploadDir, filename), bytes)
  return `/uploads/${folder}/${filename}`
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.response

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const folderInput = formData.get('folder')
    const folder = ALLOWED_FOLDERS.includes(folderInput as (typeof ALLOWED_FOLDERS)[number])
      ? (folderInput as string)
      : 'products'

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 })
    }

    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type)
    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type)
    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: 'Formats autorisés : JPEG, PNG, WebP, GIF, MP4, WebM' },
        { status: 400 }
      )
    }

    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `Fichier trop volumineux (max ${isVideo ? '25 Mo' : '8 Mo'})` },
        { status: 400 }
      )
    }

    const fallbackExt = isVideo ? '.mp4' : '.jpg'
    const filename = `${randomUUID()}${extname(file.name) || fallbackExt}`
    const bytes = Buffer.from(await file.arrayBuffer())

    const settings = await getSettings()
    const client = getSupabaseAdminClient()
    if (
      client &&
      (settings.storage?.provider === 'supabase' || process.env.NODE_ENV === 'production')
    ) {
      const bucket = settings.storage?.supabaseBucket || 'product-media'
      const path = `${folder}/${filename}`
      const { error } = await client.storage
        .from(bucket)
        .upload(path, bytes, { contentType: file.type, upsert: false })
      if (!error) {
        const {
          data: { publicUrl },
        } = client.storage.from(bucket).getPublicUrl(path)
        return NextResponse.json(
          { data: { url: publicUrl, mediaType: isVideo ? 'video' : 'image' } },
          { status: 201 }
        )
      }
      console.error(
        '[POST /api/admin/upload] Supabase upload failed, falling back to local disk',
        error
      )
    }

    const url = await saveLocally(folder, filename, bytes)
    return NextResponse.json(
      { data: { url, mediaType: isVideo ? 'video' : 'image' } },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/admin/upload]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
