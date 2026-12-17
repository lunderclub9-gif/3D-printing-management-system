// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { validate3DModelBuffer, MAX_3D_FILE_BYTES } from '@/lib/upload/validate3d'
import { createCodOrderSchema, normalizeAlgerianPhone } from '@/lib/validations/cod'
import { maskCustomerName } from '@/lib/utils/format'

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}))

describe('3D Upload Security (validate3DModelBuffer)', () => {
  it('rejects files over 25 MB', () => {
    const big = Buffer.alloc(MAX_3D_FILE_BYTES + 1, 0x41)
    const res = validate3DModelBuffer('model.obj', big)
    expect(res.ok).toBe(false)
  })

  it('rejects disallowed extensions', () => {
    const res = validate3DModelBuffer('script.exe', Buffer.from('MZ...'))
    expect(res.ok).toBe(false)
  })

  it('rejects spoofed .3mf without ZIP PK signature', () => {
    const res = validate3DModelBuffer('fake.3mf', Buffer.from('not a zip'))
    expect(res.ok).toBe(false)
  })

  it('accepts valid .3mf ZIP header', () => {
    const buf = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00])
    const res = validate3DModelBuffer('part.3mf', buf)
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.format).toBe('3MF')
  })

  it('accepts valid binary .stl matching triangle byte count', () => {
    const buf = Buffer.alloc(84 + 2 * 50)
    buf.writeUInt32LE(2, 80)
    const res = validate3DModelBuffer('bracket.stl', buf)
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.format).toBe('STL')
  })

  it('accepts valid ASCII .obj mesh', () => {
    const res = validate3DModelBuffer(
      'cube.obj',
      Buffer.from('# cube\nv 0 0 0\nv 1 0 0\nf 1 2 3\n')
    )
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.format).toBe('OBJ')
  })
})

describe('Algerian COD Phone & Order Validation', () => {
  it('normalizes +213 and spaces into 10-digit 05/06/07 format', () => {
    expect(normalizeAlgerianPhone('+213 791 54 27 62')).toBe('0791542762')
    expect(normalizeAlgerianPhone('0550-12-34-56')).toBe('0550123456')
  })

  it('rejects non-Algerian or malformed numbers', () => {
    const parsed = createCodOrderSchema.safeParse({
      customerName: 'Amine Benali',
      customerPhone: '021334455',
      wilayaCode: 16,
      commune: 'Hydra',
      deliveryType: 'STOP_DESK',
      items: [{ productId: 'prod-1', quantity: 1 }],
    })
    expect(parsed.success).toBe(false)
  })
})

describe('Tracking Privacy Masking', () => {
  it('masks surname while keeping first name readable', () => {
    expect(maskCustomerName('Amine Benali')).toBe('Amine B***')
    expect(maskCustomerName('Sarra')).toBe('Sa***')
  })
})

describe('requireAdmin() production guard', () => {
  const prevDev = process.env.NEXT_PUBLIC_DEV_MODE

  beforeEach(() => {
    vi.resetModules()
    process.env.DATABASE_URL = 'file:./prisma/dev.db'
  })

  afterEach(() => {
    process.env.NEXT_PUBLIC_DEV_MODE = prevDev
  })

  it('blocks unauthorized requests with 401 when NEXT_PUBLIC_DEV_MODE is not true', async () => {
    process.env.NEXT_PUBLIC_DEV_MODE = 'false'
    const { requireAdmin } = await import('@/lib/auth/requireAdmin')
    const guard = await requireAdmin()
    expect(guard.ok).toBe(false)
    if (!guard.ok) {
      expect(guard.response.status).toBe(401)
    }
  })

  it('allows access when NEXT_PUBLIC_DEV_MODE is true', async () => {
    process.env.NEXT_PUBLIC_DEV_MODE = 'true'
    const { requireAdmin } = await import('@/lib/auth/requireAdmin')
    const guard = await requireAdmin()
    expect(guard.ok).toBe(true)
  })
})
