import { useEffect, useRef, useState } from 'react'
import { Box, Check, Heart, Image as ImageIcon, Minus, Plus, ShoppingCart, Star, X } from 'lucide-react'
import type { Product } from '../../types/api'
import { computeDiscountedPrice, useStore } from '../../context/StoreContext'
import { useAuth } from '../../context/AuthContext'
import { productApi } from '../../services/api'
import { formatINR, resolveSwatchHex } from '../../utils/colorSwatch'
import { Product3DViewer } from '../three/Product3DViewer'
import { ProductArtwork } from '../ui/ProductArtwork'

interface ProductDetailModalProps {
  product: Product | null
  initialColor?: string
  onClose: () => void
  onRecentlyViewedUpdated?: (items: Product[]) => void
}

export function ProductDetailModal({
  product,
  initialColor,
  onClose,
  onRecentlyViewedUpdated,
}: ProductDetailModalProps) {
  const { addToCart, setIsCartOpen, isWishlisted, toggleWishlist, trackLocalRecent } = useStore()
  const { session } = useAuth()
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [qty, setQty] = useState(1)
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d')

  const onRecentCbRef = useRef(onRecentlyViewedUpdated)
  onRecentCbRef.current = onRecentlyViewedUpdated
  const trackLocalRef = useRef(trackLocalRecent)
  trackLocalRef.current = trackLocalRecent

  const productId = product?.id ?? null
  const sessionId = session?.id ?? null

  useEffect(() => {
    if (!product) return
    const firstColor =
      product.colors?.find((c) => c.color === initialColor) || product.colors?.[0]
    setSelectedColor(firstColor?.color || '')
    setSelectedSize(firstColor?.sizes?.[0]?.size || '')
    setQty(1)
    setViewMode('3d')
    trackLocalRef.current(product)

    if (sessionId) {
      productApi
        .addRecentlyViewed(product.id)
        .then((list) => onRecentCbRef.current?.(list))
        .catch(() => {
          // Non-critical telemetry
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, initialColor, sessionId])

  if (!product) return null

  const colorObj = product.colors?.find((c) => c.color === selectedColor) || product.colors?.[0]
  const sizeObj = colorObj?.sizes?.find((s) => s.size === selectedSize) || colorObj?.sizes?.[0]

  const basePrice = sizeObj?.amount ?? 0
  const discount = product.discountPercentage ?? 0
  const finalPrice = computeDiscountedPrice(basePrice, discount)
  const wished = isWishlisted(product.id)

  const handleColorPick = (colorName: string) => {
    setSelectedColor(colorName)
    const c = product.colors?.find((x) => x.color === colorName)
    if (c && !c.sizes?.some((s) => s.size === selectedSize)) {
      setSelectedSize(c.sizes?.[0]?.size || '')
    }
  }

  const handleAdd = (openBag: boolean) => {
    if (!colorObj || !sizeObj) return
    addToCart(product, colorObj.color, sizeObj.size, qty)
    if (openBag) {
      onClose()
      setIsCartOpen(true)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-light relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-3xl bg-white lg:grid-cols-12"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow transition hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Interactive 3D Stage */}
        <div className="relative flex min-h-[340px] flex-col justify-between border-b border-slate-100 bg-gradient-to-br from-[#e8f0fe] via-[#f7faff] to-[#e6fcf5] p-5 lg:col-span-6 lg:min-h-[520px] lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 font-mono text-[11px] font-bold text-[#2874f0] shadow-xs">
              <Box className="h-3.5 w-3.5" />
              {viewMode === '3d' ? 'Interactive 3D Orbit · Drag' : 'Lookbook Preview'}
            </div>

            <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  viewMode === '3d' ? 'bg-[#2874f0] text-white' : 'text-slate-600'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D
              </button>
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  viewMode === 'photo' ? 'bg-[#2874f0] text-white' : 'text-slate-600'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Photo
              </button>
            </div>
          </div>

          <div className="relative my-2 h-[320px] w-full flex-1 lg:h-[400px]">
            {viewMode === '3d' ? (
              <Product3DViewer
                colorName={colorObj?.color || 'Blue'}
                category={product.category}
                isSale={product.onSale || discount > 0}
              />
            ) : (
              <div className="h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <ProductArtwork
                  src={colorObj?.images}
                  name={product.name}
                  category={product.category}
                  colorName={colorObj?.color}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span>
              Colorway: <strong className="text-slate-900">{colorObj?.color || 'Standard'}</strong>
            </span>
            <span className="font-mono">SKU #{product.id}</span>
          </div>
        </div>

        {/* Right: Configuration & Purchase */}
        <div className="flex flex-col justify-between bg-white p-6 sm:p-8 lg:col-span-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-0.5 font-mono text-[11px] font-bold uppercase text-[#2874f0]">
                {product.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                {product.gender}
              </span>
              {product.avgRating !== undefined && product.avgRating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  {product.avgRating.toFixed(1)}
                  <Star className="h-3 w-3 fill-white" />
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`ml-auto inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition ${
                  wished
                    ? 'border-rose-300 bg-rose-50 text-[#ff4d6d]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-rose-300'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-[#ff4d6d]' : ''}`} />
                {wished ? 'Saved' : 'Wishlist'}
              </button>
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {product.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
            </div>

            <div className="flex items-baseline gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
              <span className="font-mono text-3xl font-extrabold text-slate-900">
                {formatINR(finalPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="font-mono text-sm text-slate-400 line-through">
                    {formatINR(basePrice)}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-xs font-bold text-[#ff4d6d]">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Colorway · <span className="text-slate-900">{colorObj?.color}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {product.colors?.map((col) => {
                  const active = col.color === colorObj?.color
                  const hex = resolveSwatchHex(col.color)
                  return (
                    <button
                      key={col.colorId ?? col.color}
                      type="button"
                      onClick={() => handleColorPick(col.color)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                      >
                        {active && <Check className="h-2.5 w-2.5 text-white drop-shadow" />}
                      </span>
                      {col.color}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Size
              </label>
              <div className="flex flex-wrap gap-2">
                {colorObj?.sizes?.map((sz) => {
                  const active = sz.size === sizeObj?.size
                  const szPrice = computeDiscountedPrice(sz.amount, discount)
                  return (
                    <button
                      key={sz.sizeId ?? sz.size}
                      type="button"
                      onClick={() => setSelectedSize(sz.size)}
                      className={`rounded-xl border px-3.5 py-2 text-left transition ${
                        active
                          ? 'border-[#2874f0] bg-blue-50 text-[#2874f0]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold">{sz.size}</div>
                      <div className="font-mono text-[10px] text-slate-500">{formatINR(szPrice)}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="rounded-lg p-2 text-slate-600 hover:bg-white"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm font-bold text-slate-900">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="rounded-lg p-2 text-slate-600 hover:bg-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAdd(false)}
              disabled={!sizeObj}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#ff9f00] px-5 py-3 text-sm font-extrabold text-slate-950 shadow transition hover:bg-[#ffb300] disabled:opacity-40"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>

            <button
              type="button"
              onClick={() => handleAdd(true)}
              disabled={!sizeObj}
              className="shimmer-btn relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#fb641b] px-5 py-3 text-sm font-extrabold text-white shadow transition hover:bg-[#f45106] disabled:opacity-40"
            >
              Buy Now · {formatINR(finalPrice * qty)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
