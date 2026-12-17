import { z } from 'zod'

export function normalizeAlgerianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s().-]+/g, '')
  if (cleaned.startsWith('+213')) {
    return '0' + cleaned.slice(4)
  }
  if (cleaned.startsWith('00213')) {
    return '0' + cleaned.slice(5)
  }
  return cleaned
}

export const algerianPhoneSchema = z
  .string()
  .trim()
  .transform(normalizeAlgerianPhone)
  .refine((val) => /^0[567]\d{8}$/.test(val), {
    message: 'Numéro algérien invalide (10 chiffres commençant par 05, 06 ou 07)',
  })

export const codOrderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(500),
  packId: z.string().optional().nullable(),
  selectedVariants: z.record(z.string(), z.string()).optional(),
})

export const createCodOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Nom complet requis').max(100),
  customerPhone: algerianPhoneSchema,
  wilayaCode: z.number().int().min(1).max(58),
  commune: z.string().trim().min(2, 'Commune requise').max(100),
  addressLine: z.string().trim().max(250).optional().default(''),
  deliveryType: z.enum(['STOP_DESK', 'HOME']),
  promoCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z.array(codOrderItemSchema).min(1, 'Ajoutez au moins un produit'),
})

export const createCustomQuoteSchema = z.object({
  customerName: z.string().trim().min(2, 'Nom complet requis').max(100),
  customerPhone: algerianPhoneSchema,
  wilayaCode: z.number().int().min(1).max(58).optional().nullable(),
  commune: z.string().trim().max(100).optional().nullable(),
  fileName: z.string().trim().min(1).max(200),
  fileUrl: z.string().trim().min(1),
  fileFormat: z.enum(['STL', 'OBJ', '3MF']),
  fileSizeBytes: z
    .number()
    .int()
    .min(1)
    .max(25 * 1024 * 1024),
  material: z.enum(['PLA', 'PETG']),
  color: z.string().trim().max(60).optional().default('Noir Mat'),
  infillPercent: z.number().int().min(10).max(100).default(20),
  finish: z.string().trim().max(60).optional().default('Standard (0.2mm)'),
  dimensionsNotes: z.string().trim().max(1000).optional().nullable(),
  estimatedPrice: z.number().min(0).optional().nullable(),
})
