import { NextResponse } from 'next/server'
import { getActiveWilayas } from '@/lib/data/storefront'

export async function GET() {
  try {
    const wilayas = await getActiveWilayas()
    return NextResponse.json({ data: wilayas })
  } catch (error) {
    console.error('[GET /api/wilayas]', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
