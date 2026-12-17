import { PrismaClient } from '@/app/generated/prisma'
import { PrismaPg } from '@prisma/adapter-pg'

// A second, independent connection used only for the "Sync to Supabase" feature in
// Settings. Kept separate from the primary `prisma` client (lib/prisma/client.ts) so
// local dev can keep running on SQLite while still pushing/pulling a live Supabase copy.
// Configure by setting SUPABASE_SYNC_DATABASE_URL to a Supabase Postgres connection string
// (append ?schema=studio_v2 to keep V2 isolated from existing public tables).

const globalForSync = globalThis as unknown as { supabaseSyncPrisma?: PrismaClient }

export function isSupabaseSyncConfigured() {
  return !!process.env.SUPABASE_SYNC_DATABASE_URL
}

function extractPgSchema(url: string): string | undefined {
  try {
    const schema = new URL(url).searchParams.get('schema')?.trim()
    return schema || undefined
  } catch {
    return undefined
  }
}

export function getSupabaseSyncClient(): PrismaClient {
  const url = process.env.SUPABASE_SYNC_DATABASE_URL
  if (!url) {
    throw new Error(
      'SUPABASE_SYNC_DATABASE_URL is not set. Add your Supabase connection string to .env.local to enable cloud sync.'
    )
  }

  if (globalForSync.supabaseSyncPrisma) return globalForSync.supabaseSyncPrisma

  const schema = extractPgSchema(url)
  const adapter = new PrismaPg({ connectionString: url }, schema ? { schema } : undefined)
  const client = new PrismaClient({ adapter })
  if (process.env.NODE_ENV !== 'production') globalForSync.supabaseSyncPrisma = client
  return client
}
