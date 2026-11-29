import { useState } from 'react'
import { Eye, Heart, Plus, Star } from 'lucide-react'
import type { Product } from '../../types/api'
import { computeDiscountedPrice, useStore } from '../../context/StoreContext'
import { formatINR, resolveSwatchHex } from '../../utils/colorSwatch'
import { ProductArtwork } from '../ui/ProductArtwork'
import { TiltCard3D } from '../ui/TiltCard3D'

interface ProductCard3DProps {
  product: Product
  onInspect: (product: Product, colorName: string) => void
}

export function ProductCard3D({ product, onInspect }: ProductCard3DProps) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore()
  const [selectedColorIdx, setSelectedColorIdx] = useState(0)

  const colors = product.colors || []
  const activeColor = colors[selectedColorIdx] || colors[0]
  const activeSize = activeColor?.sizes?.[0]

  const basePrice = activeSize?.amount ?? 0
  const discount = product.discountPercentage ?? 0
  const finalPrice = computeDiscountedPrice(basePrice, discount)
  const wished = isWishlisted(product.id)

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!activeColor || !activeSize) return
    addToCart(product, activeColor.color, activeSize.size, 1)
  }

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleWishlist(product)
  }

  return (
    <TiltCard3D intensity={7} className="h-full">
      <article
        onClick={() => onInspect(product, activeColor?.color || '')}
        className="card-3d-light group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:border-[#2874f0]/40"
      >
        {/* Top Image / 3D Artwork Stage */}
        <div className="relative h-32 w-full overflow-hidden border-b border-slate-100 bg-slate-50">
          <ProductArtwork
            src={activeColor?.images}
            name={product.name}
            category={product.category}
            colorName={activeColor?.color}
          />

          {/* Discount & Gender Badges */}
          <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-1">
            {(product.onSale || discount > 0) && (
              <span className="rounded-full bg-gradient-to-r from-[#ff4d6d] to-[#ff758f] px-2 py-0.5 font-mono text-[9px] font-extrabold text-white shadow">
                {discount}% OFF
              </span>
            )}
            <span className="rounded-full border border-slate-200 bg-white/90 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-700 shadow-xs">
              {product.gender}
            </span>
          </div>

          {/* Wishlist Heart */}
          <button
            type="button"
            onClick={handleWishlist}
            title={wished ? 'Remove from Wishlist' : 'Save to Wishlist'}
            className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-white/95 shadow-sm transition hover:scale-110"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                wished ? 'fill-[#ff4d6d] text-[#ff4d6d]' : 'text-slate-400 hover:text-[#ff4d6d]'
              }`}
            />
          </button>

          {/* Rating Pill */}
          {product.avgRating !== undefined && product.avgRating > 0 && (
            <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow">
              {product.avgRating.toFixed(1)}
              <Star className="h-2.5 w-2.5 fill-white text-white" />
            </div>
          )}

          {/* Hover 3D Inspect Pill */}
          <div className="absolute right-2 bottom-2 translate-y-1 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2874f0] px-2 py-0.5 text-[10px] font-bold text-white shadow">
              <Eye className="h-3 w-3" />
              3D
            </span>
          </div>
        </div>

        {/* Compact Details for 6-in-a-row */}
        <div className="flex flex-1 flex-col justify-between p-2.5">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-mono text-[9px] font-bold uppercase tracking-wider text-[#2874f0]">
                {product.category}
              </span>
            </div>
            <h3 className="font-display mt-0.5 line-clamp-1 text-xs font-bold text-slate-900 group-hover:text-[#2874f0]">
              {product.name}
            </h3>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{product.description}</p>
          </div>

          <div className="mt-2.5 space-y-2">
            {/* Color Swatches */}
            {colors.length > 0 && (
              <div className="flex items-center gap-1">
                {colors.slice(0, 4).map((col, idx) => {
                  const hex = resolveSwatchHex(col.color)
                  const active = idx === selectedColorIdx
                  return (
                    <button
                      key={col.colorId ?? col.color}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedColorIdx(idx)
                      }}
                      title={col.color}
                      className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                        active
                          ? 'scale-115 border-[#2874f0] ring-2 ring-[#2874f0]/30'
                          : 'border-slate-300 hover:scale-110'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  )
                })}
                <span className="ml-1 truncate text-[10px] text-slate-500">
                  {activeColor?.color}
                </span>
              </div>
            )}

            {/* Price & Quick Add */}
            <div className="flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
              <div className="min-w-0">
                <div className="font-mono text-sm font-extrabold text-slate-900">
                  {formatINR(finalPrice)}
                </div>
                {discount > 0 && basePrice > finalPrice && (
                  <div className="font-mono text-[10px] text-slate-400 line-through">
                    {formatINR(basePrice)}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={!activeSize}
                className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#2874f0]/10 px-2 py-1.5 text-[11px] font-bold text-[#2874f0] transition hover:bg-[#2874f0] hover:text-white disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>
          </div>
        </div>
      </article>
    </TiltCard3D>
  )
}
