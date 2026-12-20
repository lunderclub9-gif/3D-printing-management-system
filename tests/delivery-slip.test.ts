// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DELIVERY_NOTE,
  createEmptyDeliverySlipDraft,
  formatOrderItemVariant,
  orderToDeliverySlip,
  quoteToDeliverySlip,
} from '@/components/admin/v2/delivery-slip'

describe('delivery-slip helpers', () => {
  it('creates an empty manual draft with default fragile note', () => {
    const draft = createEmptyDeliverySlipDraft()
    expect(draft.orderNumber).toBe('LND-MANUEL')
    expect(draft.paymentStatus).toBe('COD')
    expect(draft.note).toBe(DEFAULT_DELIVERY_NOTE)
    expect(draft.items).toHaveLength(1)
  })

  it('formats packLabel and JSON selectedVariants cleanly', () => {
    expect(
      formatOrderItemVariant('2 Packs (20 clips)', '{"Couleur":"Noir","Fixation":"Double-face"}')
    ).toBe('2 Packs (20 clips) · Couleur: Noir · Fixation: Double-face')
    expect(formatOrderItemVariant(null, 'PLA Gris')).toBe('PLA Gris')
  })

  it('maps a studio_v2 order into a pre-filled COD slip', () => {
    const slip = orderToDeliverySlip({
      id: 'ord_1',
      orderNumber: 'LND-AB12C',
      status: 'CONFIRMED',
      customerName: 'Amine Benali',
      customerPhone: '0550123456',
      wilayaCode: 16,
      wilayaName: 'Alger',
      commune: 'Bab Ezzouar',
      addressLine: 'Cité 1200 logts',
      deliveryType: 'STOP_DESK',
      trackingNumber: 'YAL-7788',
      notes: 'Appeler après 17h',
      subtotal: 1800,
      shippingFee: 400,
      discount: 0,
      total: 2200,
      createdAt: '2026-12-19T10:30:00.000Z',
      items: [
        {
          id: 'it_1',
          productName: 'Clips de gestion de câbles',
          sku: 'CLIP-10',
          quantity: 2,
          packLabel: '2 Packs',
          selectedVariants: '{"Couleur":"Noir"}',
        },
      ],
    })

    expect(slip.orderNumber).toBe('LND-AB12C')
    expect(slip.wilayaName).toBe('16 - Alger')
    expect(slip.deliveryType).toBe('STOP_DESK')
    expect(slip.total).toBe(2200)
    expect(slip.paymentStatus).toBe('COD')
    expect(slip.items[0].variant).toBe('2 Packs · Couleur: Noir')
    expect(slip.note).toContain(DEFAULT_DELIVERY_NOTE)
    expect(slip.note).toContain('Appeler après 17h')
  })

  it('maps a studio_v2 custom quote into a delivery slip', () => {
    const slip = quoteToDeliverySlip({
      id: 'qt_1',
      quoteCode: 'DEV-99X12',
      customerName: 'Karim',
      customerPhone: '0661223344',
      wilayaName: 'Oran',
      commune: 'Es Senia',
      fileName: 'support-casque.stl',
      material: 'PETG',
      color: 'Noir',
      infillPercent: 30,
      finish: 'Lissé',
      dimensionsNotes: null,
      estimatedPrice: 2400,
      quotedPrice: 2600,
      createdAt: '2026-12-19T11:00:00.000Z',
    })

    expect(slip.orderNumber).toBe('DEV-99X12')
    expect(slip.total).toBe(2600)
    expect(slip.items[0].name).toContain('support-casque.stl')
    expect(slip.items[0].variant).toContain('PETG · Noir · Infill 30% · Lissé')
  })
})
