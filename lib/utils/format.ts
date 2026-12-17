export function formatCurrency(amount: number | string) {
  const num = Number(amount) || 0
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: Math.abs(num % 1) > 0.001 ? 2 : 0,
  })
    .format(num)
    .replace(/[\u00a0\u202f]/g, ' ')
  return `${formatted} DA`
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  }).format(new Date(date))
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

const ORDER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateOrderNumber() {
  let code = ''
  for (let i = 0; i < 5; i++) {
    code += ORDER_CHARS[Math.floor(Math.random() * ORDER_CHARS.length)]
  }
  return `LND-${code}`
}

export function generateQuoteCode() {
  let code = ''
  for (let i = 0; i < 5; i++) {
    code += ORDER_CHARS[Math.floor(Math.random() * ORDER_CHARS.length)]
  }
  return `DEV-${code}`
}

export function maskCustomerName(fullName?: string | null): string {
  if (!fullName) return 'Client'
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Client'
  const first = parts[0]
  if (parts.length === 1) {
    return first.length <= 2
      ? `${first[0]}*`
      : `${first.slice(0, 2)}${'*'.repeat(Math.min(4, first.length - 2))}`
  }
  const last = parts[parts.length - 1]
  return `${first} ${last[0]}***`
}
