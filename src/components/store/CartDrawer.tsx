import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { orderApi, paymentApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'
import { formatINR, resolveSwatchHex } from '../../utils/colorSwatch'
import { ProductArtwork } from '../ui/ProductArtwork'

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

export async function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return true
  return new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

interface CartDrawerProps {
  onRequireAuth: () => void
  onOrderSuccess: () => void
}

export function CartDrawer({ onRequireAuth, onOrderSuccess }: CartDrawerProps) {
  const {
    cart,
    cartTotal,
    cartOriginalTotal,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    pushToast,
  } = useStore()
  const { session } = useAuth()

  const [recipientName, setRecipientName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [checkoutStep, setCheckoutStep] = useState('')

  useEffect(() => {
    if (session?.name && !recipientName) {
      setRecipientName(session.name)
    }
  }, [session, recipientName])

  if (!isCartOpen) return null

  const savings = Math.max(0, Math.round((cartOriginalTotal - cartTotal) * 100) / 100)

  const handleCheckout = async () => {
    if (!session) {
      setIsCartOpen(false)
      onRequireAuth()
      pushToast({
        type: 'info',
        title: 'Login Required',
        detail: 'Sign in to place your order.',
      })
      return
    }
    if (cart.length === 0) return

    const customerName = recipientName.trim() || session.name || 'Customer'
    setSubmitting(true)
    setCheckoutStep('Placing your order...')

    try {
      const placed = await orderApi.placeOrder({
        name: customerName,
        items: cart.map((item) => ({
          product_id: item.productId,
          quantities: item.quantity,
          color: item.color,
          size: item.size,
        })),
      })

      if (!placed.orderId) throw new Error('Order created without orderId')

      setCheckoutStep('Preparing secure payment...')
      const payInfo = await paymentApi.initiate(placed.orderId)

      clearCart()
      setIsCartOpen(false)

      const loaded = await loadRazorpayScript()
      if (loaded && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: payInfo.keyId,
          amount: Math.round(payInfo.totalAmount),
          currency: 'INR',
          name: 'AETHERIA 3D',
          description: `Order #${placed.orderId}`,
          order_id: payInfo.raz_order_id,
          prefill: { name: customerName, email: session.email },
          theme: { color: '#3976df' },
          handler: () => {
            pushToast({
              type: 'success',
              title: `Payment Submitted for Order #${placed.orderId}`,
              detail: 'Your payment is being confirmed. Check My Orders for updates.',
            })
            onOrderSuccess()
          },
          modal: {
            ondismiss: () => {
              pushToast({
                type: 'info',
                title: `Order #${placed.orderId} saved as PAYMENT_PENDING`,
                detail: 'Complete payment anytime from My Orders.',
              })
              onOrderSuccess()
            },
          },
        })
        rzp.open()
      } else {
        pushToast({
          type: 'info',
          title: `Order #${placed.orderId} Created`,
          detail: 'Online checkout is unavailable. You can finish payment from My Orders.',
        })
        onOrderSuccess()
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Checkout Failed',
        detail: extractApiError(err, 'Unable to place order or reserve inventory.'),
      })
    } finally {
      setSubmitting(false)
      setCheckoutStep('')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 text-slate-900">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-5 w-5 text-[#3976df]" />
            <h2 className="font-display text-lg font-extrabold">Shopping Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white/80 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto bg-[#f2f7ff] p-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
                <ShoppingCart className="h-7 w-7 text-slate-400" />
              </div>
              <p className="font-display mt-4 text-base font-bold text-slate-900">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Explore Trending, New Products, or On Sale deals to add items.
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100">
                  <ProductArtwork
                    src={item.image}
                    name={item.name}
                    category={item.category}
                    colorName={item.color}
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-slate-300"
                          style={{ backgroundColor: resolveSwatchHex(item.color) }}
                        />
                        <span>{item.color}</span>
                        <span>·</span>
                        <span className="font-mono font-semibold text-[#3976df]">
                          Size {item.size}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-sm font-extrabold text-slate-900">
                        {formatINR(item.unitPrice * item.quantity)}
                      </div>
                      {item.discountPercentage > 0 && (
                        <div className="text-[10px] text-slate-400 line-through">
                          {formatINR(item.originalPrice * item.quantity)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-4 border-t border-slate-200 bg-white p-5">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Recipient Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Enter recipient full name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </div>

            <div className="space-y-1 text-sm">
              {savings > 0 && (
                <div className="flex justify-between text-xs font-semibold text-emerald-600">
                  <span>Discount Savings</span>
                  <span className="font-mono">-{formatINR(savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono text-xl text-[#3976df]">{formatINR(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleCheckout()}
              className="shimmer-btn relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#3976df] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-[#2865c8] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{checkoutStep || 'Processing...'}</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  <span>Place Order & Pay</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Secure checkout</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
