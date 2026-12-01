import { useState } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { AdminStudioView } from './components/admin/AdminStudioView'
import { AuthModal } from './components/auth/AuthModal'
import { Navbar, type AppView } from './components/layout/Navbar'
import { OrdersView } from './components/orders/OrdersView'
import { ProfileView } from './components/profile/ProfileView'
import { CartDrawer } from './components/store/CartDrawer'
import { StorefrontView } from './components/store/StorefrontView'
import { ToastStack } from './components/ui/ToastStack'
import { WishlistView } from './components/wishlist/WishlistView'
import { AuthProvider, useAuth } from './context/AuthContext'
import { StoreProvider } from './context/StoreContext'

const COPYRIGHT_YEAR = new Date().getFullYear()

function AppShell() {
  const { isBootstrapping } = useAuth()
  const [activeView, setActiveView] = useState<AppView>('store')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [storefrontKey, setStorefrontKey] = useState(0)

  const goHome = () => {
    setActiveView('store')
    setSearchInput('')
    setSearchKeyword('')
    setStorefrontKey((current) => current + 1)
  }

  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f2f7ff] px-4 text-center">
        <div className="glass-light flex flex-col items-center gap-4 rounded-3xl px-10 py-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
          </div>
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#3976df]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading your store...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-[#f2f7ff] text-slate-900">
      {/* Soft color accents behind the glass surfaces */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[480px] w-[480px] rounded-full bg-sky-200/45 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 h-[420px] w-[420px] rounded-full bg-violet-200/35 blur-[120px]" />
        <div className="absolute -bottom-32 left-10 h-[380px] w-[380px] rounded-full bg-blue-100/65 blur-[120px]" />
      </div>

      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        onGoHome={goHome}
        onOpenAuth={() => setAuthModalOpen(true)}
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={(q) => setSearchKeyword(q)}
      />

      <main className="pb-16">
        {activeView === 'store' && (
          <StorefrontView
            key={storefrontKey}
            searchKeyword={searchKeyword}
            onClearSearch={() => {
              setSearchInput('')
              setSearchKeyword('')
            }}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
        {activeView === 'wishlist' && (
          <WishlistView onBrowseStore={() => setActiveView('store')} />
        )}
        {activeView === 'orders' && <OrdersView onOpenAuth={() => setAuthModalOpen(true)} />}
        {activeView === 'profile' && <ProfileView onOpenAuth={() => setAuthModalOpen(true)} />}
        {activeView === 'admin' && <AdminStudioView />}
      </main>

      <footer className="mt-8 border-t border-blue-100 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="font-display text-lg font-extrabold text-slate-900">AETHERIA 3D</div>
            <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
              Discover your next favourite look, from everyday essentials to standout pieces.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Explore</h2>
            <button
              type="button"
              onClick={goHome}
              className="mt-3 block text-sm text-slate-500 transition hover:text-[#3976df]"
            >
              Shop all products
            </button>
            <button
              type="button"
              onClick={() => setActiveView('wishlist')}
              className="mt-2 block text-sm text-slate-500 transition hover:text-[#3976df]"
            >
              My wishlist
            </button>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your account</h2>
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="mt-3 block text-sm text-slate-500 transition hover:text-[#3976df]"
            >
              My orders
            </button>
            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className="mt-2 block text-sm text-slate-500 transition hover:text-[#3976df]"
            >
              My profile
            </button>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Here to help</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Visit My Orders to check a purchase or review your delivery details in My Profile.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-4 text-center text-xs text-slate-500">
          © {COPYRIGHT_YEAR} AETHERIA 3D. All rights reserved.
        </div>
      </footer>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <CartDrawer
        onRequireAuth={() => setAuthModalOpen(true)}
        onOrderSuccess={() => setActiveView('orders')}
      />
      <ToastStack />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </AuthProvider>
  )
}
