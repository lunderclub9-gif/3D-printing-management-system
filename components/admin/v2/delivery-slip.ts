export type DeliverySlipFormat = 'thermal' | 'a4'
export type DeliverySlipPaymentStatus = 'COD' | 'PAID'

export interface DeliverySlipItem {
  id: string
  name: string
  variant: string
  quantity: number
}

export interface DeliverySlipDraft {
  orderNumber: string
  orderDate: string
  customerName: string
  customerPhone: string
  wilayaName: string
  commune: string
  addressLine: string
  deliveryType: 'HOME' | 'STOP_DESK'
  trackingNumber: string
  items: DeliverySlipItem[]
  subtotal: number
  shippingFee: number
  discount: number
  total: number
  paymentStatus: DeliverySlipPaymentStatus
  note: string
}

export interface OrderSourceRecord {
  id: string
  orderNumber: string
  status: string
  customerName: string
  customerPhone: string
  customerEmail?: string | null
  wilayaCode: number | null
  wilayaName: string
  commune: string
  addressLine: string
  deliveryType: string
  trackingNumber: string | null
  notes: string | null
  subtotal: number
  shippingFee: number
  discount: number
  total: number
  createdAt: string
  items: Array<{
    id: string
    productName: string
    sku: string
    quantity: number
    packLabel: string | null
    selectedVariants: string | null
  }>
}

export interface QuoteSourceRecord {
  id: string
  quoteCode: string
  customerName: string
  customerPhone: string
  wilayaName: string | null
  commune: string | null
  fileName: string
  material: string
  color: string | null
  infillPercent: number
  finish: string | null
  dimensionsNotes: string | null
  estimatedPrice: number | null
  quotedPrice: number | null
  createdAt: string
}

export const DEFAULT_DELIVERY_NOTE = 'Fragile - Impression 3D, appeler le client avant livraison.'

export function formatSlipDate(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date()
  if (Number.isNaN(date.getTime())) return String(iso ?? '')
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatOrderItemVariant(
  packLabel: string | null | undefined,
  selectedVariants: string | null | undefined
): string {
  const parts: string[] = []
  if (packLabel) parts.push(packLabel)
  if (selectedVariants) {
    try {
      const parsed = JSON.parse(selectedVariants) as Record<string, string>
      for (const [key, val] of Object.entries(parsed)) {
        if (val) parts.push(`${key}: ${val}`)
      }
    } catch {
      if (selectedVariants.trim()) parts.push(selectedVariants.trim())
    }
  }
  return parts.join(' · ')
}

export function createEmptyDeliverySlipDraft(): DeliverySlipDraft {
  return {
    orderNumber: 'LND-MANUEL',
    orderDate: formatSlipDate(),
    customerName: '',
    customerPhone: '',
    wilayaName: '',
    commune: '',
    addressLine: '',
    deliveryType: 'HOME',
    trackingNumber: '',
    items: [{ id: 'item-1', name: '', variant: '', quantity: 1 }],
    subtotal: 0,
    shippingFee: 0,
    discount: 0,
    total: 0,
    paymentStatus: 'COD',
    note: DEFAULT_DELIVERY_NOTE,
  }
}

export function orderToDeliverySlip(order: OrderSourceRecord): DeliverySlipDraft {
  const wilaya =
    order.wilayaCode && order.wilayaName
      ? `${String(order.wilayaCode).padStart(2, '0')} - ${order.wilayaName}`
      : (order.wilayaName ?? '')

  const items: DeliverySlipItem[] =
    order.items.length > 0
      ? order.items.map((item) => ({
          id: item.id,
          name: item.productName,
          variant: formatOrderItemVariant(item.packLabel, item.selectedVariants),
          quantity: item.quantity,
        }))
      : [{ id: 'item-1', name: 'Commande Impression 3D', variant: '', quantity: 1 }]

  return {
    orderNumber: order.orderNumber,
    orderDate: formatSlipDate(order.createdAt),
    customerName: order.customerName ?? '',
    customerPhone: order.customerPhone ?? '',
    wilayaName: wilaya,
    commune: order.commune ?? '',
    addressLine: order.addressLine ?? '',
    deliveryType: order.deliveryType === 'STOP_DESK' ? 'STOP_DESK' : 'HOME',
    trackingNumber: order.trackingNumber ?? '',
    items,
    subtotal: Number(order.subtotal) || 0,
    shippingFee: Number(order.shippingFee) || 0,
    discount: Number(order.discount) || 0,
    total: Number(order.total) || 0,
    paymentStatus: 'COD',
    note: order.notes?.trim()
      ? `${DEFAULT_DELIVERY_NOTE} | Client : ${order.notes.trim()}`
      : DEFAULT_DELIVERY_NOTE,
  }
}

export function quoteToDeliverySlip(quote: QuoteSourceRecord): DeliverySlipDraft {
  const unitPrice = Number(quote.quotedPrice ?? quote.estimatedPrice ?? 0) || 0
  const variantParts = [
    quote.material,
    quote.color || 'Standard',
    `Infill ${quote.infillPercent}%`,
    quote.finish ? quote.finish : null,
  ].filter(Boolean)

  return {
    orderNumber: quote.quoteCode,
    orderDate: formatSlipDate(quote.createdAt),
    customerName: quote.customerName ?? '',
    customerPhone: quote.customerPhone ?? '',
    wilayaName: quote.wilayaName ?? '',
    commune: quote.commune ?? '',
    addressLine: '',
    deliveryType: 'HOME',
    trackingNumber: '',
    items: [
      {
        id: quote.id,
        name: `Impression Sur Mesure — ${quote.fileName}`,
        variant: variantParts.join(' · '),
        quantity: 1,
      },
    ],
    subtotal: unitPrice,
    shippingFee: 0,
    discount: 0,
    total: unitPrice,
    paymentStatus: 'COD',
    note: quote.dimensionsNotes?.trim()
      ? `${DEFAULT_DELIVERY_NOTE} | Devis : ${quote.dimensionsNotes.trim()}`
      : DEFAULT_DELIVERY_NOTE,
  }
}
