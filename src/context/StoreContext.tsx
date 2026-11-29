import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CartItem, Product } from '../types/api'

const CART_STORAGE_KEY = 'aetheria_cart_v1'
const WISHLIST_STORAGE_KEY = 'aetheria_wishlist_v1'
const RECENT_STORAGE_KEY = 'aetheria_recent_v1'

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info'
  title: string
  detail?: string
}

interface StoreContextValue {
  cart: CartItem[]
  cartCount: number
  cartTotal: number
  cartOriginalTotal: number
  isCartOpen: boolean
  setIsCartOpen: (open: boolean) => void
  addToCart: (product: Product, colorName: string, sizeName: string, quantity?: number) => void
  updateQuantity: (key: string, quantity: number) => void
  removeFromCart: (key: string) => void
  clearCart: () => void
  wishlist: Product[]
  wishlistCount: number
  isWishlisted: (productId: number) => boolean
  toggleWishlist: (product: Product) => void
  removeFromWishlist: (productId: number) => void
  localRecent: Product[]
  trackLocalRecent: (product: Product) => void
  toasts: ToastMessage[]
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
  demoMode: boolean
  setDemoMode: (val: boolean) => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

export function computeDiscountedPrice(amount: number, discountPct?: number) {
  if (!discountPct || discountPct <= 0) return Math.round(amount * 100) / 100
  return Math.round(amount * (1 - discountPct / 100) * 100) / 100
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as CartItem[]) : []
    } catch {
      return []
    }
  })

  const [wishlist, setWishlist] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as Product[]) : []
    } catch {
      return []
    }
  })

  const [localRecent, setLocalRecent] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as Product[]) : []
    } catch {
      return []
    }
  })

  const [isCartOpen, setIsCartOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Ignore storage failures
    }
  }, [cart])

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      // Ignore storage failures
    }
  }, [wishlist])

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(localRecent))
    } catch {
      // Ignore storage failures
    }
  }, [localRecent])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const addToCart = useCallback(
    (product: Product, colorName: string, sizeName: string, quantity = 1) => {
      const colorObj = product.colors?.find((c) => c.color === colorName) || product.colors?.[0]
      const sizeObj = colorObj?.sizes?.find((s) => s.size === sizeName) || colorObj?.sizes?.[0]
      if (!colorObj || !sizeObj) return

      const discount = product.discountPercentage ?? 0
      const unitPrice = computeDiscountedPrice(sizeObj.amount, discount)
      const key = `${product.id}::${colorObj.color}::${sizeObj.size}`

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key)
        if (existing) {
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: item.quantity + quantity } : item
          )
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            category: product.category,
            color: colorObj.color,
            size: sizeObj.size,
            unitPrice,
            originalPrice: sizeObj.amount,
            discountPercentage: discount,
            quantity,
            image: colorObj.images || '',
          },
        ]
      })

      pushToast({
        type: 'success',
        title: 'Added to Cart',
        detail: `${product.name} · ${colorObj.color} (${sizeObj.size})`,
      })
    },
    [pushToast]
  )

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key))
      return
    }
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, quantity } : item)))
  }, [])

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key))
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  const isWishlisted = useCallback(
    (productId: number) => wishlist.some((item) => item.id === productId),
    [wishlist]
  )

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlist((prev) => {
        const exists = prev.some((p) => p.id === product.id)
        if (exists) {
          pushToast({
            type: 'info',
            title: 'Removed from Wishlist',
            detail: product.name,
          })
          return prev.filter((p) => p.id !== product.id)
        }
        pushToast({
          type: 'success',
          title: 'Saved to Wishlist',
          detail: product.name,
        })
        return [product, ...prev]
      })
    },
    [pushToast]
  )

  const removeFromWishlist = useCallback((productId: number) => {
    setWishlist((prev) => prev.filter((p) => p.id !== productId))
  }, [])

  const trackLocalRecent = useCallback((product: Product) => {
    setLocalRecent((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id)
      return [product, ...filtered].slice(0, 12)
    })
  }, [])

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const cartTotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100) / 100,
    [cart]
  )
  const cartOriginalTotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0) * 100) / 100,
    [cart]
  )
  const wishlistCount = wishlist.length

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartCount,
        cartTotal,
        cartOriginalTotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        wishlistCount,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        localRecent,
        trackLocalRecent,
        toasts,
        pushToast,
        dismissToast,
        demoMode,
        setDemoMode,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
