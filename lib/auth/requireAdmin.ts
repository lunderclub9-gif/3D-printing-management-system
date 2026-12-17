import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/auth/adminSession'
import { createClient } from '@/lib/supabase/server'
import { getSupabaseEnv } from '@/lib/supabase/env'
import { prisma } from '@/lib/prisma/client'

export type AdminGuardResult =
  | { ok: true; mode: 'dev' | 'admin-cookie' | 'supabase-admin'; actor: string }
  | { ok: false; response: NextResponse }

/**
 * Enforces admin authentication for all /api/admin/* and privileged mutation routes.
 * - When NEXT_PUBLIC_DEV_MODE === 'true', allows local dev access.
 * - Otherwise requires either a valid signed ADMIN_SESSION_COOKIE or an authenticated
 *   Supabase user whose role in `users` (or JWT metadata) is ADMIN or STAFF.
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  if (process.env.NEXT_PUBLIC_DEV_MODE === 'true') {
    return { ok: true, mode: 'dev', actor: 'dev-mode' }
  }

  const cookieStore = await cookies()
  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  if (verifyAdminSessionToken(adminToken)) {
    return {
      ok: true,
      mode: 'admin-cookie',
      actor: process.env.ADMIN_EMAIL || 'admin',
    }
  }

  const { isConfigured } = getSupabaseEnv()
  if (isConfigured) {
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const metaRole =
          (user.app_metadata?.role as string | undefined) ||
          (user.user_metadata?.role as string | undefined)
        if (metaRole === 'ADMIN' || metaRole === 'STAFF') {
          return {
            ok: true,
            mode: 'supabase-admin',
            actor: user.email || user.id,
          }
        }

        const adminEmail = process.env.ADMIN_EMAIL
        if (adminEmail && user.email === adminEmail) {
          return {
            ok: true,
            mode: 'supabase-admin',
            actor: user.email,
          }
        }

        const dbUser = await prisma.user.findFirst({
          where: {
            OR: [{ id: user.id }, ...(user.email ? [{ email: user.email }] : [])],
          },
          select: { role: true, email: true },
        })

        if (dbUser && (dbUser.role === 'ADMIN' || dbUser.role === 'STAFF')) {
          return {
            ok: true,
            mode: 'supabase-admin',
            actor: dbUser.email,
          }
        }

        return {
          ok: false,
          response: NextResponse.json(
            { error: 'Forbidden: admin access required' },
            { status: 403 }
          ),
        }
      }
    } catch (error) {
      console.error('[requireAdmin] Supabase auth check failed', error)
    }
  }

  return {
    ok: false,
    response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
  }
}
