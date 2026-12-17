import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartItem {
  key?: string
  productId: string
  slug?: string
  name: string
  price: number
  imageUrl?: string | null
  quantity: number
  packId?: string | null
  packLabel?: string | null
  selectedVariants?: Record<string, string>
}

function buildCartKey(item: Pick<CartItem, 'productId' | 'packId' | 'selectedVariants'>): string {
  const variantKey = item.selectedVariants
    ? Object.keys(item.selectedVariants)
        .sort()
        .map((k) => `${k}:${item.selectedVariants![k]}`)
        .join('|')
    : ''
  return `${item.productId}::${item.packId ?? ''}::${variantKey}`
}

interface CartStore {
  items: CartItem[]
  isOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  addItem: (item: CartItem) => void
  removeItem: (keyOrProductId: string) => void
  updateQuantity: (keyOrProductId: string, quantity: number) => void
  clearCart: () => void
  total: () => number
  itemCount: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      openDrawer: () => set({ isOpen: true }),
      closeDrawer: () => set({ isOpen: false }),

      addItem: (item) =>
        set((state) => {
          const itemKey = item.key ?? buildCartKey(item)
          const existing = state.items.find((i) => (i.key ?? i.productId) === itemKey)
          if (existing) {
            return {
              isOpen: true,
              items: state.items.map((i) =>
                (i.key ?? i.productId) === itemKey
                  ? { ...i, quantity: i.quantity + item.quantity }
                  : i
              ),
            }
          }
          return {
            isOpen: true,
            items: [...state.items, { ...item, key: itemKey }],
          }
        }),

      removeItem: (keyOrProductId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => (i.key ?? i.productId) !== keyOrProductId && i.productId !== keyOrProductId
          ),
        })),

      updateQuantity: (keyOrProductId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter(
                  (i) => (i.key ?? i.productId) !== keyOrProductId && i.productId !== keyOrProductId
                )
              : state.items.map((i) =>
                  (i.key ?? i.productId) === keyOrProductId || i.productId === keyOrProductId
                    ? { ...i, quantity }
                    : i
                ),
        })),

      clearCart: () => set({ items: [] }),

      total: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),

      itemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    {
      name: 'lunder3d-cart',
      partialize: (state) => ({ items: state.items }),
    }
  )
)
