import { useEffect, useRef, useState } from 'react'
import {
  Box,
  ChevronDown,
  Heart,
  LogOut,
  Package,
  Search,
  ShoppingCart,
  User,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'

export type AppView = 'store' | 'wishlist' | 'orders' | 'profile' | 'admin'

interface NavbarProps {
  activeView: AppView
  onNavigate: (view: AppView) => void
  onGoHome: () => void
  onOpenAuth: () => void
  searchQuery: string
  onSearchChange: (q: string) => void
  onSearchSubmit: (q: string) => void
}

export function Navbar({
  activeView,
  onNavigate,
  onGoHome,
  onOpenAuth,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}: NavbarProps) {
  const { session, profile, logout } = useAuth()
  const { cartCount, wishlistCount, setIsCartOpen } = useStore()

  const [menuOpen, setMenuOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const initials = session?.name
    ? session.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U'

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#1e5eff] via-[#2874f0] to-[#3685ff] text-white shadow-[0_8px_28px_-8px_rgba(30,94,255,0.45)]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Go to home"
          className="group flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 shadow-inner backdrop-blur-md transition-transform duration-300 group-hover:rotate-12">
            <Box className="h-5 w-5 text-[#ffe500]" />
          </div>
          <div>
            <div className="font-display flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-white">
              AETHERIA
              <span className="rounded bg-[#ffe500] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0f172a]">
                3D
              </span>
            </div>
            <p className="text-[10px] font-medium italic tracking-wide text-blue-100">
              Explore <span className="font-bold text-[#ffe500]">Plus ✦</span>
            </p>
          </div>
        </button>

        {/* Flipkart-style Wide White Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onNavigate('store')
            onSearchSubmit(searchQuery)
          }}
          className="order-3 flex w-full flex-1 items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-slate-800 shadow-md md:order-2 md:mx-4 md:max-w-xl"
        >
          <Search className="h-4 w-4 shrink-0 text-[#2874f0]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search for Jackets, Footwear, Boys, Girls, Brands and More..."
            className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('')
                onSearchSubmit('')
              }}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              Clear
            </button>
          )}
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2874f0] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1e5eff]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </button>
        </form>

        {/* Right Actions: user menu, wishlist, and cart */}
        <div className="order-2 flex items-center gap-2 sm:gap-3 md:order-3">
          {/* Wishlist Button */}
          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              activeView === 'wishlist'
                ? 'bg-white text-[#2874f0] shadow'
                : 'bg-white/12 text-white hover:bg-white/22'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                activeView === 'wishlist' ? 'fill-[#ff4d6d] text-[#ff4d6d]' : 'text-white'
              }`}
            />
            <span className="hidden sm:inline">Wishlist</span>
            {wishlistCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff4d6d] px-1 font-mono text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* User Avatar / Login */}
          {session ? (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-white/30 bg-white/15 py-1 pr-3 pl-1 text-left backdrop-blur-md transition hover:bg-white/25"
              >
                {/* Circular Avatar */}
                <div className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#ffe500] via-[#ff9f00] to-[#ff4d6d] font-display text-xs font-extrabold text-slate-900 shadow">
                  {profile?.img ? (
                    <img
                      src={profile.img}
                      alt={session.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <span className="max-w-[110px] truncate text-xs font-bold text-white">
                  Hi, {session.name}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-blue-100 transition-transform ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 text-slate-800 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.28)]">
                  <div className="border-b border-slate-100 px-4 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">
                        Hi, {session.name}
                      </span>
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#2874f0]">
                        {session.role === 'ROLE_ADMIN' ? 'ADMIN' : 'MEMBER'}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-slate-500">{session.email}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onNavigate('profile')
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2874f0]"
                  >
                    <User className="h-4 w-4 text-[#2874f0]" />
                    <span>My Profile (Edit Details)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onNavigate('orders')
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2874f0]"
                  >
                    <Package className="h-4 w-4 text-[#ff9f00]" />
                    <span>My Orders</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onNavigate('wishlist')
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2874f0]"
                  >
                    <Heart className="h-4 w-4 text-[#ff4d6d]" />
                    <span>Wishlist ({wishlistCount})</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      void logout()
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="shimmer-btn relative overflow-hidden rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#2874f0] shadow-md transition hover:bg-blue-50"
            >
              Login
            </button>
          )}

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-1.5 rounded-xl bg-[#ff9f00] px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-[#ffb300]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-950 px-1 font-mono text-[10px] font-bold text-[#ffe500]">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
