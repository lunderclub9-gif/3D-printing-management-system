// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'

const mockRequireAdmin = vi.fn()
const mockRevalidatePath = vi.fn()

const mockTx = {
  order: {
    findUnique: vi.fn(),
    delete: vi.fn(),
  },
  printJob: { deleteMany: vi.fn() },
  orderItem: { deleteMany: vi.fn() },
  orderStatusLog: { deleteMany: vi.fn() },
  quotation: { deleteMany: vi.fn() },
  invoice: { deleteMany: vi.fn() },
}

const mockTransaction = vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx))

vi.mock('@/lib/auth/requireAdmin', () => ({
  requireAdmin: () => mockRequireAdmin(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}))

vi.mock('@/lib/prisma/client', () => ({
  prisma: {
    $transaction: (cb: (tx: typeof mockTx) => Promise<unknown>) => mockTransaction(cb),
  },
}))

import { DELETE } from '@/app/api/admin/orders/[id]/route'

function makeReq() {
  return new NextRequest('http://localhost:3001/api/admin/orders/ord_123', {
    method: 'DELETE',
  })
}

describe('DELETE /api/admin/orders/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRequireAdmin.mockResolvedValue({ ok: true, mode: 'admin-cookie', actor: 'admin' })
    mockTx.printJob.deleteMany.mockResolvedValue({ count: 0 })
    mockTx.orderItem.deleteMany.mockResolvedValue({ count: 1 })
    mockTx.orderStatusLog.deleteMany.mockResolvedValue({ count: 1 })
    mockTx.quotation.deleteMany.mockResolvedValue({ count: 0 })
    mockTx.invoice.deleteMany.mockResolvedValue({ count: 0 })
    mockTx.order.delete.mockResolvedValue({ id: 'ord_123', orderNumber: 'LND-ABC12' })
  })

  it('rejects unauthenticated requests before touching the database', async () => {
    mockRequireAdmin.mockResolvedValue({
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    })

    const res = await DELETE(makeReq(), { params: Promise.resolve({ id: 'ord_123' }) })
    expect(res.status).toBe(401)
    expect(mockTransaction).not.toHaveBeenCalled()
  })

  it('returns 404 when the order does not exist', async () => {
    mockTx.order.findUnique.mockResolvedValue(null)

    const res = await DELETE(makeReq(), { params: Promise.resolve({ id: 'missing_id' }) })
    const json = await res.json()

    expect(res.status).toBe(404)
    expect(json).toEqual({ success: false, error: 'Commande introuvable' })
    expect(mockTx.order.delete).not.toHaveBeenCalled()
  })

  it('deletes dependent records (including printJobs) and the order in a transaction', async () => {
    mockTx.order.findUnique.mockResolvedValue({ id: 'ord_123', orderNumber: 'LND-ABC12' })

    const res = await DELETE(makeReq(), { params: Promise.resolve({ id: 'ord_123' }) })
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json).toEqual({ success: true, id: 'ord_123', orderNumber: 'LND-ABC12' })
    expect(mockTx.printJob.deleteMany).toHaveBeenCalledWith({ where: { orderId: 'ord_123' } })
    expect(mockTx.orderItem.deleteMany).toHaveBeenCalledWith({ where: { orderId: 'ord_123' } })
    expect(mockTx.orderStatusLog.deleteMany).toHaveBeenCalledWith({
      where: { orderId: 'ord_123' },
    })
    expect(mockTx.quotation.deleteMany).toHaveBeenCalledWith({ where: { orderId: 'ord_123' } })
    expect(mockTx.invoice.deleteMany).toHaveBeenCalledWith({ where: { orderId: 'ord_123' } })
    expect(mockTx.order.delete).toHaveBeenCalledWith({ where: { id: 'ord_123' } })
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin/dashboard')
  })

  it('returns 500 with an explicit JSON error on database failure', async () => {
    mockTransaction.mockRejectedValueOnce(new Error('DB connection failed'))

    const res = await DELETE(makeReq(), { params: Promise.resolve({ id: 'ord_123' }) })
    const json = await res.json()

    expect(res.status).toBe(500)
    expect(json.success).toBe(false)
    expect(json.error).toContain('DB connection failed')
  })
})
