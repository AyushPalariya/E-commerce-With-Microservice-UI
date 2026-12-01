import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Loader2,
  Mail,
  Package,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { orderApi, paymentApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'
import type { OrderPlace } from '../../types/api'
import { formatINR } from '../../utils/colorSwatch'
import { loadRazorpayScript } from '../store/CartDrawer'

interface OrdersViewProps {
  onOpenAuth: () => void
}

function getItemsTotal(order: OrderPlace) {
  const total = (order.items || []).reduce(
    (sum, item) =>
      sum + (item.subAmount ?? (item.perAmount ?? 0) * (item.quantities ?? 0)),
    0
  )
  return Math.round(total * 100) / 100
}

function getStatusLabel(status?: string) {
  return (status || 'UNKNOWN').toLowerCase().replace(/_/g, ' ')
}

export function OrdersView({ onOpenAuth }: OrdersViewProps) {
  const { session } = useAuth()
  const { pushToast } = useStore()
  const [orders, setOrders] = useState<OrderPlace[]>([])
  const [loading, setLoading] = useState(true)
  const [payingId, setPayingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null)

  const fetchOrders = useCallback(async () => {
    if (!session) return
    try {
      const data = await orderApi.getMyOrders()
      setOrders(data || [])
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to load orders',
        detail: extractApiError(err),
      })
    } finally {
      setLoading(false)
    }
  }, [session, pushToast])

  useEffect(() => {
    void fetchOrders()
  }, [fetchOrders])

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-light rounded-3xl p-10">
          <Package className="mx-auto h-12 w-12 text-[#3976df]" />
          <h2 className="font-display mt-4 text-2xl font-extrabold text-slate-900">Your Orders</h2>
          <p className="mt-2 text-sm text-slate-500">
            Login once to view your order history and complete Razorpay checkout.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#3976df] px-6 py-3 text-sm font-bold text-white shadow"
          >
            Login Now
          </button>
        </div>
      </div>
    )
  }

  const handlePayNow = async (order: OrderPlace) => {
    if (!order.orderId) return
    setPayingId(order.orderId)
    try {
      const pay = await paymentApi.initiate(order.orderId)
      const loaded = await loadRazorpayScript()
      if (loaded && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: pay.keyId,
          amount: Math.round(pay.totalAmount),
          currency: 'INR',
          name: 'AETHERIA 3D',
          description: `Order #${order.orderId}`,
          order_id: pay.raz_order_id,
          prefill: { name: order.name, email: session.email },
          theme: { color: '#3976df' },
          handler: () => {
            pushToast({
              type: 'success',
              title: `Payment Submitted (#${order.orderId})`,
              detail: 'Refreshing orders...',
            })
            void fetchOrders()
          },
        })
        rzp.open()
      } else {
        pushToast({
          type: 'info',
          title: 'Payment is ready',
          detail: 'Online checkout is unavailable. Please try again later.',
        })
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Payment Initiation Failed',
        detail: extractApiError(err),
      })
    } finally {
      setPayingId(null)
    }
  }

  const handleDeleteOrder = async (orderId: number) => {
    setDeletingId(orderId)
    try {
      await orderApi.deleteOrder(orderId)
      setOrders((prev) => prev.filter((order) => order.orderId !== orderId))
      pushToast({ type: 'success', title: `Order #${orderId} cancelled` })
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', detail: extractApiError(err) })
    } finally {
      setDeletingId(null)
    }
  }

  const selectedOrder = orders.find((order) => order.orderId === selectedOrderId)
  const filteredOrders = orders.filter((order) => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return true
    return [
      order.orderId,
      order.name,
      order.status,
      ...(order.items || []).map((item) => item.product_name),
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query))
  })

  if (selectedOrder) {
    const itemTotal = getItemsTotal(selectedOrder)
    const orderTotal = selectedOrder.totalAmount ?? itemTotal
    const isPaid = selectedOrder.status === 'PAID'

    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => setSelectedOrderId(null)}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#3976df] hover:text-blue-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Orders
        </button>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">My Orders / Order details</p>
            <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
              Order #{selectedOrder.orderId}
            </h1>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold capitalize text-[#3976df]">
            {getStatusLabel(selectedOrder.status)}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.9fr)]">
          <section className="space-y-5">
            <div className="glass-light rounded-2xl p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {isPaid ? 'Payment complete' : 'Order status'}
                  </h2>
                  <p className="text-xs capitalize text-slate-500">
                    {getStatusLabel(selectedOrder.status)}
                  </p>
                </div>
              </div>

              <h3 className="mb-3 text-sm font-bold text-slate-800">
                Items in this order ({selectedOrder.items?.length ?? 0})
              </h3>
              <div className="divide-y divide-slate-100">
                {(selectedOrder.items || []).map((item, index) => {
                  const quantity = item.quantities ?? 0
                  const lineTotal =
                    item.subAmount ?? (item.perAmount ?? 0) * quantity
                  const unitPrice =
                    item.perAmount ?? (quantity > 0 ? lineTotal / quantity : 0)

                  return (
                    <div
                      key={item.id ?? `${selectedOrder.orderId}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#3976df]">
                          <Package className="h-6 w-6" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {item.product_name || `Product #${item.product_id}`}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.color} · Size {item.size} · Qty {quantity}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {formatINR(unitPrice)} each
                          </p>
                        </div>
                      </div>
                      <p className="ml-auto text-sm font-bold text-slate-900">
                        {formatINR(lineTotal)}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="glass-light rounded-2xl p-5 sm:p-6">
              <h2 className="font-display mb-4 text-lg font-bold text-slate-900">
                Customer details
              </h2>
              <div className="space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <UserRound className="h-4 w-4 text-slate-400" />
                  {selectedOrder.name}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400" />
                  {selectedOrder.userEmail || session.email}
                </p>
                {selectedOrder.datetime && (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    {new Date(selectedOrder.datetime).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            <div className="glass-light rounded-2xl p-5">
              <h2 className="font-display border-b border-slate-100 pb-4 text-lg font-bold text-slate-900">
                Price details
              </h2>
              <div className="space-y-3 py-4 text-sm">
                <div className="flex justify-between gap-3 text-slate-600">
                  <span>Items total</span>
                  <span>{formatINR(itemTotal)}</span>
                </div>
                <div className="flex justify-between gap-3 text-slate-600">
                  <span>Delivery charges</span>
                  <span className="font-semibold text-emerald-600">Free</span>
                </div>
                <div className="flex justify-between gap-3 border-t border-dashed border-slate-200 pt-3 font-extrabold text-slate-900">
                  <span>Total amount</span>
                  <span>{formatINR(orderTotal)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                Payment: <span className="font-bold">{isPaid ? 'Paid' : getStatusLabel(selectedOrder.status)}</span>
              </div>
            </div>

            {selectedOrder.status === 'PAYMENT_PENDING' && selectedOrder.orderId && (
              <button
                type="button"
                disabled={payingId === selectedOrder.orderId}
                onClick={() => void handlePayNow(selectedOrder)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3976df] px-4 py-3 text-sm font-bold text-white shadow transition hover:bg-orange-600 disabled:opacity-60"
              >
                {payingId === selectedOrder.orderId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Pay Now
              </button>
            )}
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">My Orders</h1>
        <p className="mt-1 text-sm text-slate-500">View your purchases and payment status</p>
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search your orders here"
          className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>

      {loading && orders.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#3976df]" />
        </div>
      ) : orders.length === 0 ? (
        <div className="glass-light rounded-3xl p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900">No orders placed yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Add products to your cart to place your first order.
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="glass-light rounded-2xl p-10 text-center text-sm text-slate-500">
          No orders match “{searchQuery}”.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order, index) => {
            const status = order.status || 'UNKNOWN'
            const isPendingPay = status === 'PAYMENT_PENDING'
            const isSuccess = ['PAID', 'DELIVERED', 'CONFIRMED', 'SUCCESS'].includes(status)
            const itemCount = (order.items || []).reduce(
              (sum, item) => sum + (item.quantities ?? 0),
              0
            )

            return (
              <div
                key={order.orderId ?? `order-${index}`}
                className="glass-light overflow-hidden rounded-2xl transition hover:border-blue-200 hover:shadow-lg"
              >
                <div className="flex flex-wrap items-center gap-3 p-4 sm:gap-5 sm:p-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (order.orderId) setSelectedOrderId(order.orderId)
                    }}
                    className="grid min-w-0 flex-1 grid-cols-[64px_minmax(0,1fr)_auto_16px] items-center gap-3 text-left sm:grid-cols-[76px_minmax(0,1fr)_auto_auto_16px]"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50 text-[#3976df]">
                      <Package className="h-7 w-7" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {order.items?.[0]?.product_name || `Order #${order.orderId}`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'} · Order #{order.orderId}
                      </p>
                      {order.datetime && (
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(order.datetime).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize sm:text-xs ${
                        isSuccess
                          ? 'bg-emerald-100 text-emerald-700'
                          : isPendingPay
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {getStatusLabel(status)}
                    </span>
                    <span className="hidden text-right text-sm font-extrabold text-slate-900 sm:block">
                      {formatINR(order.totalAmount ?? getItemsTotal(order))}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <div className="ml-[76px] flex w-full items-center justify-between gap-2 sm:ml-0 sm:w-auto sm:justify-end">
                    <span className="text-sm font-extrabold text-slate-900 sm:hidden">
                      {formatINR(order.totalAmount ?? getItemsTotal(order))}
                    </span>
                    <div className="flex items-center gap-2">
                      {isPendingPay && order.orderId && (
                        <button
                          type="button"
                          disabled={payingId === order.orderId}
                          onClick={() => void handlePayNow(order)}
                          className="flex items-center gap-1.5 rounded-lg bg-[#3976df] px-3 py-2 text-xs font-bold text-white shadow disabled:opacity-60"
                        >
                          {payingId === order.orderId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="h-3.5 w-3.5" />
                          )}
                          Pay Now
                        </button>
                      )}
                      {order.orderId && (
                        <button
                          type="button"
                          disabled={deletingId === order.orderId}
                          onClick={() => {
                            if (order.orderId) void handleDeleteOrder(order.orderId)
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                          title="Delete Order"
                          aria-label={`Delete order ${order.orderId}`}
                        >
                          {deletingId === order.orderId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
