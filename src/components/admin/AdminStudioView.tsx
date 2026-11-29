import { useCallback, useEffect, useState } from 'react'
import { Boxes, Eraser, Layers, PackagePlus, RefreshCw, Trash2, Users } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { inventoryApi, orderApi, productApi, userApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'
import type { InventoryDto, OrderPlace, Product, ReservationEntity, UserProfile } from '../../types/api'
import { formatINR } from '../../utils/colorSwatch'

type StudioTab = 'products' | 'inventory' | 'orders' | 'users'

export function AdminStudioView() {
  const { pushToast } = useStore()
  const [tab, setTab] = useState<StudioTab>('products')
  const [loading, setLoading] = useState(false)

  const [products, setProducts] = useState<Product[]>([])
  const [stocks, setStocks] = useState<InventoryDto[]>([])
  const [reservations, setReservations] = useState<ReservationEntity[]>([])
  const [orders, setOrders] = useState<OrderPlace[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])

  const [pName, setPName] = useState('')
  const [pCategory, setPCategory] = useState('Outerwear')
  const [pDesc, setPDesc] = useState('')
  const [pGender, setPGender] = useState('UNISEX')
  const [pColor, setPColor] = useState('Black')
  const [pImage, setPImage] = useState('')
  const [pSize, setPSize] = useState('L')
  const [pAmount, setPAmount] = useState('2499')
  const [pDiscount, setPDiscount] = useState('15')
  const [pStockQty, setPStockQty] = useState('50')

  const refreshTab = useCallback(async () => {
    setLoading(true)
    try {
      if (tab === 'products') {
        try {
          const res = await productApi.getAll(0, 20)
          setProducts(res.content || [])
        } catch {
          setProducts([])
        }
      } else if (tab === 'inventory') {
        const [st, resv] = await Promise.all([
          inventoryApi.getAllStocks().catch(() => []),
          inventoryApi.getReserved().catch(() => []),
        ])
        setStocks(st)
        setReservations(resv)
      } else if (tab === 'orders') {
        const all = await orderApi.getAllOrders()
        setOrders(all || [])
      } else if (tab === 'users') {
        const allUsers = await userApi.getAllProfiles()
        setUsers(allUsers || [])
      }
    } catch (err) {
      pushToast({ type: 'error', title: 'Studio Fetch Error', detail: extractApiError(err) })
    } finally {
      setLoading(false)
    }
  }, [tab, pushToast])

  useEffect(() => {
    void refreshTab()
  }, [refreshTab])

  const handleAddProductAndInventory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const created = await productApi.addProducts([
        {
          name: pName.trim(),
          category: pCategory.trim(),
          description: pDesc.trim(),
          gender: pGender,
          avgRating: 4.8,
          discountPercentage: Number(pDiscount) || 0,
          colors: [
            {
              color: pColor.trim(),
              colorOrderSequence: 1,
              images:
                pImage.trim() ||
                'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
              sizes: [{ size: pSize.trim(), amount: Number(pAmount) || 999 }],
            },
          ],
        },
      ])

      const newProd = created[0]
      if (newProd?.id && Number(pStockQty) > 0) {
        const invGender =
          newProd.gender === 'BOYS' || newProd.gender === 'GIRLS'
            ? 'UNISEX'
            : newProd.gender
        await inventoryApi.addInventory([
          {
            name: newProd.name,
            productId: newProd.id,
            gender: invGender,
            colors: newProd.colors.map((c) => ({
              colorId: c.colorId,
              color: c.color,
              images: c.images,
              sizes: c.sizes.map((s) => ({
                sizeId: s.sizeId,
                size: s.size,
                totalQuantity: Number(pStockQty) || 25,
              })),
            })),
          },
        ])
      }

      pushToast({
        type: 'success',
        title: `Created "${newProd.name}" (#${newProd.id})`,
        detail: 'Product & Inventory synced.',
      })
      setPName('')
      setPDesc('')
      void refreshTab()
    } catch (err) {
      pushToast({ type: 'error', title: 'Create Failed', detail: extractApiError(err) })
    }
  }

  const handleDeleteProduct = async (id: number) => {
    try {
      await productApi.deleteProducts([id])
      setProducts((prev) => prev.filter((p) => p.id !== id))
      pushToast({ type: 'success', title: `Deleted Product #${id}` })
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete Failed', detail: extractApiError(err) })
    }
  }

  const handleClearCache = async () => {
    try {
      await productApi.clearCache()
      pushToast({ type: 'success', title: 'Redis Product Cache Cleared' })
    } catch (err) {
      pushToast({ type: 'error', title: 'Cache Clear Failed', detail: extractApiError(err) })
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Microservices Operations Studio
          </h1>
          <p className="text-xs text-slate-500">
            Manage products, stock, orders, and customer accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleClearCache()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Eraser className="h-3.5 w-3.5 text-[#ff9f00]" />
            Clear Redis Cache
          </button>
          <button
            type="button"
            onClick={() => void refreshTab()}
            className="flex items-center gap-1.5 rounded-xl bg-[#2874f0] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'products', label: 'Products Catalog', icon: PackagePlus },
            { id: 'inventory', label: 'Inventory & Reservations', icon: Boxes },
            { id: 'orders', label: 'All Orders', icon: Layers },
            { id: 'users', label: 'User Profiles', icon: Users },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              tab === id
                ? 'bg-[#2874f0] text-white shadow'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleAddProductAndInventory(e)}
            className="glass-light space-y-3.5 rounded-3xl p-6 lg:col-span-5"
          >
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              Add Product + Initial Stock
            </h3>
            <input
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Product Name"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2874f0]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                placeholder="Category"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2874f0]"
              />
              <select
                value={pGender}
                onChange={(e) => setPGender(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#2874f0]"
              >
                <option value="UNISEX">UNISEX</option>
                <option value="MALE">MALE</option>
                <option value="FEMALE">FEMALE</option>
                <option value="BOYS">BOYS</option>
                <option value="GIRLS">GIRLS</option>
              </select>
            </div>
            <textarea
              required
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Product description..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2874f0]"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                required
                value={pColor}
                onChange={(e) => setPColor(e.target.value)}
                placeholder="Color"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              />
              <input
                required
                value={pSize}
                onChange={(e) => setPSize(e.target.value)}
                placeholder="Size (L)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              />
              <input
                required
                type="number"
                value={pAmount}
                onChange={(e) => setPAmount(e.target.value)}
                placeholder="Price"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={pDiscount}
                onChange={(e) => setPDiscount(e.target.value)}
                placeholder="Discount %"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              />
              <input
                type="number"
                value={pStockQty}
                onChange={(e) => setPStockQty(e.target.value)}
                placeholder="Initial Stock Qty"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              />
            </div>
            <input
              value={pImage}
              onChange={(e) => setPImage(e.target.value)}
              placeholder="Image URL (optional)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#fb641b] py-3 text-sm font-extrabold text-white shadow hover:bg-[#f45106]"
            >
              Publish Product & Stock
            </button>
          </form>

          <div className="glass-light space-y-3 rounded-3xl p-6 lg:col-span-7">
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              Catalog Items ({products.length})
            </h3>
            {products.length === 0 ? (
              <p className="text-xs text-slate-500">No products to display yet.</p>
            ) : (
              <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-xs"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        #{p.id} · {p.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {p.category} · {p.gender} · {p.colors?.length || 0} colorways
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="glass-light rounded-3xl p-6">
            <h3 className="font-display mb-4 text-lg font-extrabold text-slate-900">
              Live Stock Levels ({stocks.length})
            </h3>
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {stocks.map((st) => (
                <div
                  key={st.id ?? st.productId}
                  className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-xs"
                >
                  <div className="font-bold text-slate-900">
                    {st.name} <span className="font-mono text-xs text-[#2874f0]">#{st.productId}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {st.colors?.flatMap((c) =>
                      c.sizes?.map((s) => (
                        <span
                          key={`${c.color}-${s.size}`}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700"
                        >
                          {c.color}/{s.size}: <strong className="text-[#2874f0]">{s.totalQuantity}</strong>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))}
              {stocks.length === 0 && (
                <p className="text-xs text-slate-500">No inventory records available.</p>
              )}
            </div>
          </div>

          <div className="glass-light rounded-3xl p-6">
            <h3 className="font-display mb-4 text-lg font-extrabold text-slate-900">
              Active Reservations ({reservations.length})
            </h3>
            <div className="max-h-96 space-y-2.5 overflow-y-auto">
              {reservations.map((r, i) => (
                <div
                  key={r.id ?? i}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 font-mono text-xs shadow-xs"
                >
                  <span className="text-slate-800">
                    Order #{r.orderId} · Prod #{r.productId} ({r.color}/{r.size})
                  </span>
                  <span className="font-bold text-emerald-600">Qty {r.quantity}</span>
                </div>
              ))}
              {reservations.length === 0 && (
                <p className="text-xs text-slate-500">No active stock reservations.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="glass-light rounded-3xl p-6">
          <h3 className="font-display mb-4 text-lg font-extrabold text-slate-900">
            All Platform Orders ({orders.length})
          </h3>
          <div className="space-y-2.5">
            {orders.map((o) => (
              <div
                key={o.orderId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-4 py-3 text-xs shadow-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#2874f0]">#{o.orderId}</span> ·{' '}
                  <span className="font-semibold text-slate-900">{o.name}</span> ({o.userEmail})
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-[#2874f0]">
                    {o.status}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    {formatINR(o.totalAmount ?? 0)}
                  </span>
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="text-xs text-slate-500">No orders found.</p>}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-light rounded-3xl p-6">
          <h3 className="font-display mb-4 text-lg font-extrabold text-slate-900">
            Registered Profiles ({users.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="rounded-xl border border-slate-100 bg-white p-4 text-xs shadow-xs"
              >
                <div className="font-bold text-slate-900">{u.name}</div>
                <div className="text-slate-500">{u.email}</div>
                <div className="mt-1 font-mono text-[11px] font-bold text-[#2874f0]">
                  ID #{u.id} · {u.phone_no}
                </div>
                {(u.city || u.country) && (
                  <div className="mt-1 text-slate-500">
                    {[u.city, u.state, u.country].filter(Boolean).join(', ')}
                  </div>
                )}
              </div>
            ))}
            {users.length === 0 && <p className="text-xs text-slate-500">No user profiles found.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
