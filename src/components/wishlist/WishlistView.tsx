import { useState } from 'react'
import { Heart, ShoppingCart, Sparkles, Trash2 } from 'lucide-react'
import { computeDiscountedPrice, useStore } from '../../context/StoreContext'
import type { Product } from '../../types/api'
import { formatINR } from '../../utils/colorSwatch'
import { ProductArtwork } from '../ui/ProductArtwork'
import { TiltCard3D } from '../ui/TiltCard3D'
import { ProductDetailModal } from '../store/ProductDetailModal'

interface WishlistViewProps {
  onBrowseStore: () => void
}

export function WishlistView({ onBrowseStore }: WishlistViewProps) {
  const { wishlist, removeFromWishlist, addToCart } = useStore()
  const [inspected, setInspected] = useState<{ product: Product; color: string } | null>(null)

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6">
      <div className="glass-light flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-[#ff4d6d]">
            <Heart className="h-6 w-6 fill-[#ff4d6d]" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">My Wishlist</h1>
            <p className="text-xs text-slate-500">
              {wishlist.length} saved {wishlist.length === 1 ? 'item' : 'items'} · Tap any card to
              view in 3D or move straight to your cart
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBrowseStore}
          className="flex items-center gap-1.5 rounded-xl bg-[#3976df] px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-[#2865c8]"
        >
          <Sparkles className="h-4 w-4" />
          Continue Shopping
        </button>
      </div>

      {wishlist.length === 0 ? (
        <div className="glass-light rounded-3xl p-14 text-center">
          <Heart className="mx-auto h-12 w-12 text-rose-300" />
          <h2 className="font-display mt-4 text-xl font-bold text-slate-900">
            Your Wishlist is Empty
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tap the heart icon on any product card to save favorites here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {wishlist.map((product) => {
            const firstColor = product.colors?.[0]
            const firstSize = firstColor?.sizes?.[0]
            const price = computeDiscountedPrice(
              firstSize?.amount ?? 0,
              product.discountPercentage
            )
            return (
              <TiltCard3D key={product.id} intensity={6}>
                <div
                  onClick={() =>
                    setInspected({ product, color: firstColor?.color || '' })
                  }
                  className="card-3d-light group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl"
                >
                  <div className="relative h-40 w-full overflow-hidden border-b border-slate-100">
                    <ProductArtwork
                      src={firstColor?.images}
                      name={product.name}
                      category={product.category}
                      colorName={firstColor?.color}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeFromWishlist(product.id)
                      }}
                      title="Remove from Wishlist"
                      className="absolute top-2 right-2 rounded-full bg-white/95 p-1.5 text-slate-400 shadow hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <span className="font-mono text-[9px] font-bold uppercase text-[#3976df]">
                        {product.category} · {product.gender}
                      </span>
                      <h3 className="font-display mt-0.5 line-clamp-1 text-xs font-bold text-slate-900">
                        {product.name}
                      </h3>
                      <div className="mt-1 font-mono text-sm font-extrabold text-slate-900">
                        {formatINR(price)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!firstColor || !firstSize}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (firstColor && firstSize) {
                          addToCart(product, firstColor.color, firstSize.size, 1)
                          removeFromWishlist(product.id)
                        }
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-[#3976df] py-2 text-[11px] font-extrabold text-slate-950 transition hover:bg-[#2865c8] disabled:opacity-40"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Move to Cart
                    </button>
                  </div>
                </div>
              </TiltCard3D>
            )
          })}
        </div>
      )}

      <ProductDetailModal
        product={inspected?.product || null}
        initialColor={inspected?.color}
        onClose={() => setInspected(null)}
        onProductSelect={(product, color) => setInspected({ product, color })}
      />
    </div>
  )
}
