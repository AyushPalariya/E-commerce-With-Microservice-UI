import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  Loader2,
  Percent,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react'
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from '../../data/demoCatalog'
import { useAuth } from '../../context/AuthContext'
import { computeDiscountedPrice, useStore } from '../../context/StoreContext'
import { productApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'
import type { Product, ProductFilters, ProductGender } from '../../types/api'
import { formatINR } from '../../utils/colorSwatch'
import { Hero3DCanvas } from '../three/Hero3DCanvas'
import { ProductArtwork } from '../ui/ProductArtwork'
import { ProductCard3D } from './ProductCard3D'
import { ProductDetailModal } from './ProductDetailModal'

type FeedFilter = 'all' | 'new' | 'sale' | 'trending' | 'discount10' | 'discount30'
type GenderFilter = 'ALL' | ProductGender
type ProductFilterDraft = {
  averageRating: string
  gender: string
  onSale: string
  color: string
  productSize: string
  minPrice: string
  maxPrice: string
}

const EMPTY_PRODUCT_FILTER_DRAFT: ProductFilterDraft = {
  averageRating: '',
  gender: '',
  onSale: '',
  color: '',
  productSize: '',
  minPrice: '',
  maxPrice: '',
}

const HERO_SLIDES = [
  {
    id: 'sale30',
    badge: 'MEGA FLASH SALE · UP TO 30% OFF',
    title: 'Big Billion 3D Style Drop',
    subtitle:
      'Shop standout jackets, sneakers, and accessories with up to 30% off.',
    cta: 'Shop 30% Off',
    action: 'discount30' as const,
    gradient: 'from-[#dceaff] via-[#e6ecff] to-[#e6e9ff]',
    accentHex: '#7c8df5',
  },
  {
    id: 'new',
    badge: 'FRESH ARRIVALS · NEW PRODUCTS',
    title: 'Next-Gen New Products',
    subtitle:
      'Just landed in the catalog — inspect every colorway in interactive 3D before adding to your bag.',
    cta: 'Explore New Drops',
    action: 'new' as const,
    gradient: 'from-[#d9efff] via-[#e2f2ff] to-[#dceaff]',
    accentHex: '#69a8ef',
  },
  {
    id: 'trending',
    badge: 'HOT RIGHT NOW · TRENDING',
    title: 'Most Loved Trending Picks',
    subtitle:
      'Discover popular styles chosen by shoppers across every category.',
    cta: 'View Trending',
    action: 'trending' as const,
    gradient: 'from-[#e3e7ff] via-[#e9e9ff] to-[#e8edff]',
    accentHex: '#9b8cf4',
  },
  {
    id: 'kids',
    badge: 'KIDS & JUNIORS · BOYS & GIRLS',
    title: 'Playful Boys & Girls Edit',
    subtitle:
      'Vibrant, ultra-light sneakers, quilted bombers, and soft cardigans crafted for Boys and Girls.',
    cta: 'Shop Boys & Girls',
    action: 'BOYS' as const,
    gradient: 'from-[#d9edff] via-[#e4f0ff] to-[#e5e9ff]',
    accentHex: '#77a9ef',
  },
  {
    id: 'unisex',
    badge: 'CURATED UNISEX · ON SALE',
    title: 'Signature Unisex & Luxury Deals',
    subtitle:
      'Explore versatile styles, save your favourites, and find your next signature look.',
    cta: 'Shop On Sale',
    action: 'sale' as const,
    gradient: 'from-[#dfe8ff] via-[#e5e9ff] to-[#f0e9ff]',
    accentHex: '#9888ed',
  },
]

interface HeroBannerCarouselProps {
  isAuthenticated: boolean
  onSelectFilter: (nextFeed: FeedFilter) => void
  onSelectGender: (g: GenderFilter) => void
  onOpenAuth: () => void
}

function HeroBannerCarousel({
  isAuthenticated,
  onSelectFilter,
  onSelectGender,
  onOpenAuth,
}: HeroBannerCarouselProps) {
  const [slideIdx, setSlideIdx] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)

  // Auto-swipe 5 hero banners every 4.5s without re-rendering StorefrontView
  useEffect(() => {
    if (heroPaused) return
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [heroPaused])

  const activeSlide = HERO_SLIDES[slideIdx]

  return (
    <section
      onMouseEnter={() => setHeroPaused(true)}
      onMouseLeave={() => setHeroPaused(false)}
      className={`relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-r ${activeSlide.gradient} text-slate-900 shadow-[0_24px_50px_-18px_rgba(70,110,180,0.25)] transition-all duration-700`}
    >
      <div className="pointer-events-none absolute -top-20 right-[28%] h-56 w-56 rounded-full border-[28px] border-white/25" />
      <div className="pointer-events-none absolute -right-10 -bottom-28 h-72 w-72 rounded-full bg-white/25 blur-2xl" />
      <div className="grid grid-cols-1 items-center gap-4 px-6 py-7 sm:px-10 lg:grid-cols-12 lg:py-8">
        <div className="z-10 space-y-4 lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-3.5 py-1 font-mono text-[11px] font-bold tracking-wider text-blue-800 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            {activeSlide.badge}
          </span>

          <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-4xl lg:text-5xl">
            {activeSlide.title}
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {activeSlide.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (activeSlide.action === 'BOYS') {
                  onSelectGender('BOYS')
                } else {
                  onSelectFilter(activeSlide.action)
                }
              }}
              className="shimmer-btn relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-[#3976df] px-6 py-3 text-sm font-extrabold text-white shadow-[0_8px_20px_-8px_rgba(57,118,223,0.65)] transition hover:scale-[1.02]"
            >
              {activeSlide.cta}
              <ArrowRight className="h-4 w-4" />
            </button>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-xl border border-white/80 bg-white/55 px-5 py-3 text-xs font-bold text-slate-700 backdrop-blur-md hover:bg-white/85"
              >
                Sign in to continue
              </button>
            )}
          </div>
        </div>

        <div className="relative h-[230px] w-full sm:h-[270px] lg:col-span-5 lg:h-[290px]">
          <Hero3DCanvas accentColor={activeSlide.accentHex} />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        aria-label="Previous Banner"
        className="absolute top-1/2 left-3 z-20 -translate-y-1/2 rounded-full border border-white/80 bg-white/85 p-2 text-slate-700 shadow-md transition hover:scale-110 hover:bg-white"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
        aria-label="Next Banner"
        className="absolute top-1/2 right-3 z-20 -translate-y-1/2 rounded-full border border-white/80 bg-white/85 p-2 text-slate-700 shadow-md transition hover:scale-110 hover:bg-white"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
        {HERO_SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlideIdx(idx)}
            aria-label={`Go to banner ${idx + 1}`}
            className={`h-2 rounded-full transition-all ${
              idx === slideIdx ? 'w-8 bg-[#3976df]' : 'w-2 bg-slate-400/50 hover:bg-slate-500'
            }`}
          />
        ))}
      </div>
    </section>
  )
}

interface StorefrontViewProps {
  searchKeyword: string
  onClearSearch: () => void
  onOpenAuth: () => void
}

export function StorefrontView({
  searchKeyword,
  onClearSearch,
  onOpenAuth,
}: StorefrontViewProps) {
  const { session } = useAuth()
  const { demoMode, setDemoMode, localRecent } = useStore()
  const sessionId = session?.id ?? null

  // Shelves (6 cards per row)
  const [trendingList, setTrendingList] = useState<Product[]>([])
  const [newList, setNewList] = useState<Product[]>([])
  const [saleList, setSaleList] = useState<Product[]>([])
  const [serverRecent, setServerRecent] = useState<Product[]>([])

  // Main filterable catalog
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [feed, setFeed] = useState<FeedFilter>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [gender, setGender] = useState<GenderFilter>('ALL')
  const [productFilterDraft, setProductFilterDraft] = useState<ProductFilterDraft>({ ...EMPTY_PRODUCT_FILTER_DRAFT })
  const [productFilters, setProductFilters] = useState<ProductFilters>({})
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filterValidationError, setFilterValidationError] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState<string | null>(null)

  const [inspected, setInspected] = useState<{ product: Product; color: string } | null>(null)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const catalogRequestId = useRef(0)
  const filterKey = JSON.stringify([demoMode, searchKeyword, selectedCategory, gender, feed, productFilters])
  const filterKeyRef = useRef(filterKey)
  const loadedFilterKeyRef = useRef<string | null>(null)
  const previousFilterKey = useRef(filterKey)

  useLayoutEffect(() => {
    filterKeyRef.current = filterKey
  }, [filterKey])

  // Public shelves: only load on mount or when demoMode toggles
  const loadPublicShelves = useCallback(async () => {
    if (demoMode) {
      setCategories(DEMO_CATEGORIES)
      setTrendingList(DEMO_PRODUCTS.slice(0, 6))
      setNewList([...DEMO_PRODUCTS].reverse().slice(0, 6))
      setSaleList(
        DEMO_PRODUCTS.filter((p) => p.onSale || (p.discountPercentage ?? 0) > 0).slice(0, 6)
      )
      return
    }

    const [catsRes, trendRes, newRes, saleRes] = await Promise.allSettled([
      productApi.categories(),
      productApi.trending(0, 6),
      productApi.newProducts(0, 6),
      productApi.saleProducts(0, 6),
    ])

    if (catsRes.status === 'fulfilled') setCategories(catsRes.value || [])
    if (trendRes.status === 'fulfilled') setTrendingList((trendRes.value.content || []).slice(0, 6))
    if (newRes.status === 'fulfilled') setNewList((newRes.value.content || []).slice(0, 6))
    if (saleRes.status === 'fulfilled') setSaleList((saleRes.value.content || []).slice(0, 6))
  }, [demoMode])

  // Recently viewed shelf: only fetches when logged-in user changes
  const loadRecentlyViewed = useCallback(async () => {
    if (demoMode || !sessionId) {
      setServerRecent([])
      return
    }

    try {
      const rv = await productApi.getRecentlyViewed()
      setServerRecent((rv || []).slice(0, 10))
    } catch {
      setServerRecent([])
    }
  }, [demoMode, sessionId])

  const loadCatalog = useCallback(async () => {
    const requestId = ++catalogRequestId.current
    if (page === 0) loadedFilterKeyRef.current = null
    setLoading(true)
    setBackendError(null)

    if (demoMode) {
      let filtered = [...DEMO_PRODUCTS]
      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase()
        filtered = filtered.filter(
          (p) =>
            p.name.toLowerCase().includes(kw) ||
            p.category.toLowerCase().includes(kw) ||
            p.gender.toLowerCase().includes(kw) ||
            p.description.toLowerCase().includes(kw)
        )
      } else if (selectedCategory) {
        filtered = filtered.filter(
          (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
        )
      } else if (gender !== 'ALL') {
        filtered = filtered.filter((p) => p.gender.toUpperCase() === gender)
      } else if (feed === 'sale') {
        filtered = filtered.filter((p) => p.onSale || (p.discountPercentage ?? 0) > 0)
      } else if (feed === 'discount10') {
        filtered = filtered.filter((p) => (p.discountPercentage ?? 0) >= 10)
      } else if (feed === 'discount30') {
        filtered = filtered.filter((p) => (p.discountPercentage ?? 0) >= 30)
      } else if (feed === 'new') {
        filtered = [...filtered].reverse()
      }
      const minimumRating = productFilters.averageRating
      if (minimumRating !== undefined) {
        filtered = filtered.filter((product) => (product.avgRating ?? 0) >= minimumRating)
      }
      const filteredGender = productFilters.gender
      if (filteredGender) {
        filtered = filtered.filter((product) => product.gender.toUpperCase() === filteredGender.toUpperCase())
      }
      const saleStatus = productFilters.onSale
      if (saleStatus !== undefined) {
        filtered = filtered.filter((product) => Boolean(product.onSale) === saleStatus)
      }
      const selectedColor = productFilters.color
      if (selectedColor) {
        filtered = filtered.filter((product) =>
          product.colors.some((color) => color.color.toLowerCase().includes(selectedColor.toLowerCase()))
        )
      }
      const selectedSize = productFilters.product_size
      if (selectedSize) {
        filtered = filtered.filter((product) =>
          product.colors.some((color) =>
            color.sizes.some((size) => size.size.toLowerCase() === selectedSize.toLowerCase())
          )
        )
      }
      const minimumPrice = productFilters.minPrice
      const maximumPrice = productFilters.maxPrice
      if (minimumPrice !== undefined || maximumPrice !== undefined) {
        filtered = filtered.filter((product) => {
          const prices = product.colors.flatMap((color) => color.sizes.map((size) => size.amount))
          const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0
          return (
            (minimumPrice === undefined || lowestPrice >= minimumPrice) &&
            (maximumPrice === undefined || lowestPrice <= maximumPrice)
          )
        })
      }
      setProducts(filtered)
      setTotalPages(1)
      loadedFilterKeyRef.current = filterKey
      if (requestId === catalogRequestId.current) setLoading(false)
      return
    }

    try {
      let res
      if (searchKeyword.trim() || Object.keys(productFilters).length > 0) {
        res = await productApi.getAll(page, 12, {
          ...productFilters,
          search: searchKeyword.trim() || undefined,
        })
      } else if (selectedCategory) {
        res = await productApi.byCategory(selectedCategory, page, 12)
      } else if (gender !== 'ALL') {
        res = await productApi.byGender(gender, page, 12)
      } else if (feed === 'new') {
        res = await productApi.newProducts(page, 12)
      } else if (feed === 'sale' || feed === 'discount10' || feed === 'discount30') {
        res = await productApi.saleProducts(page, 12)
      } else if (feed === 'trending') {
        res = await productApi.trending(page, 12)
      } else {
        res = await productApi.getAll(page, 12)
      }

      let items = res.content || []
      if (!searchKeyword.trim()) {
        if (feed === 'discount10') {
          items = items.filter((p) => (p.discountPercentage ?? 0) >= 10)
        } else if (feed === 'discount30') {
          items = items.filter((p) => (p.discountPercentage ?? 0) >= 30)
        }
      }
      if (requestId !== catalogRequestId.current) return
      if (page === 0) loadedFilterKeyRef.current = filterKey
      setProducts((current) => (page === 0 ? items : [...current, ...items]))
      setTotalPages(Math.max(1, res.totalPages || 1))
    } catch (err) {
      if (requestId !== catalogRequestId.current) return
      const msg = extractApiError(err, 'Unable to load products')
      if (msg.toLowerCase().includes('page does not exist')) {
        if (page === 0) {
          setProducts([])
          setTotalPages(1)
        } else {
          setTotalPages(page)
        }
      } else {
        setBackendError(msg)
        if (page === 0) setProducts([])
        else setTotalPages(page + 1)
      }
    } finally {
      if (requestId === catalogRequestId.current) setLoading(false)
    }
  }, [demoMode, searchKeyword, selectedCategory, gender, feed, page, filterKey, productFilters])

  useEffect(() => {
    void loadPublicShelves()
  }, [loadPublicShelves])

  useEffect(() => {
    void loadRecentlyViewed()
  }, [loadRecentlyViewed])

  useEffect(() => {
    if (previousFilterKey.current !== filterKey) {
      previousFilterKey.current = filterKey
      catalogRequestId.current += 1
      setProducts([])
      setTotalPages(1)
      if (page !== 0) {
        setPage(0)
        return
      }
    }
    void loadCatalog()
  }, [filterKey, page, loadCatalog])

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (
      !sentinel ||
      loading ||
      products.length === 0 ||
      loadedFilterKeyRef.current !== filterKey ||
      page + 1 >= totalPages
    ) {
      return
    }

    const observedFilterKey = filterKey
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          !entry?.isIntersecting ||
          filterKeyRef.current !== observedFilterKey ||
          loadedFilterKeyRef.current !== observedFilterKey
        ) {
          return
        }
        observer.unobserve(entry.target)
        setPage((current) => (current === page ? current + 1 : current))
      },
      { rootMargin: '240px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [filterKey, loading, page, products.length, totalPages])

  useEffect(() => {
    if (searchKeyword.trim() || selectedCategory) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [searchKeyword, selectedCategory])

  const handleRecentlyViewedUpdated = useCallback((list: Product[]) => {
    setServerRecent((list || []).slice(0, 10))
  }, [])

  const recentlyViewed =
    !demoMode && sessionId && serverRecent.length > 0 ? serverRecent : localRecent.slice(0, 10)
  const hasSearch = searchKeyword.trim().length > 0
  const showCatalogOnly = hasSearch || Boolean(selectedCategory) || Object.keys(productFilters).length > 0
  const hasMore = page + 1 < totalPages
  const clearProductFilters = () => {
    setProductFilterDraft({ ...EMPTY_PRODUCT_FILTER_DRAFT })
    setProductFilters({})
    setFilterValidationError('')
    setPage(0)
  }

  const applyProductFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const minPrice = productFilterDraft.minPrice.trim() ? Number(productFilterDraft.minPrice) : undefined
    const maxPrice = productFilterDraft.maxPrice.trim() ? Number(productFilterDraft.maxPrice) : undefined
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setFilterValidationError('Minimum price cannot be greater than maximum price.')
      return
    }

    setFilterValidationError('')
    setSelectedCategory('')
    setGender('ALL')
    setFeed('all')
    const filters: ProductFilters = {}
    if (productFilterDraft.averageRating) filters.averageRating = Number(productFilterDraft.averageRating)
    if (productFilterDraft.gender) filters.gender = productFilterDraft.gender
    if (productFilterDraft.onSale !== '') filters.onSale = productFilterDraft.onSale === 'true'
    if (productFilterDraft.color.trim()) filters.color = productFilterDraft.color.trim()
    if (productFilterDraft.productSize.trim()) filters.product_size = productFilterDraft.productSize.trim()
    if (minPrice !== undefined) filters.minPrice = minPrice
    if (maxPrice !== undefined) filters.maxPrice = maxPrice
    setProductFilters(filters)
    setPage(0)
  }

  const jumpToCatalogWithFilter = (nextFeed: FeedFilter) => {
    clearProductFilters()
    setSelectedCategory('')
    setGender('ALL')
    setFeed(nextFeed)
    setPage(0)
    document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' })
  }

  const selectGender = (g: GenderFilter) => {
    clearProductFilters()
    setSelectedCategory('')
    setFeed('all')
    setGender(g)
    setPage(0)
    document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' })
  }

  const selectCategory = (cat: string) => {
    clearProductFilters()
    setGender('ALL')
    setFeed('all')
    setSelectedCategory(cat === selectedCategory ? '' : cat)
    setPage(0)
  }

  const renderShelf = (
    title: string,
    badge: string,
    items: Product[],
    accentClass: string,
    onViewAll?: () => void
  ) => {
    if (items.length === 0) return null
    return (
      <section className="glass-light rounded-3xl p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              {title}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${accentClass}`}
            >
              {badge}
            </span>
          </div>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="flex items-center gap-1 rounded-xl bg-[#3976df] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#2865c8]"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {/* 6 Cards in 1 Row on Desktop */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {items.slice(0, 6).map((p) => (
            <ProductCard3D
              key={`${title}-${p.id}`}
              product={p}
              onInspect={(prod, color) => setInspected({ product: prod, color })}
            />
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-3 py-4 sm:px-6">
      {/* FLIPKART-STYLE GENDER & CATEGORY TOP BAR */}
      {!showCatalogOnly && (
        <section className="glass-light rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Shop For:
              </span>
              {(['ALL', 'MALE', 'FEMALE', 'UNISEX', 'BOYS', 'GIRLS'] as GenderFilter[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => selectGender(g)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    gender === g
                      ? 'bg-gradient-to-r from-[#3976df] to-[#6688e8] text-white shadow-md'
                      : 'bg-blue-50 text-slate-700 hover:bg-blue-100 hover:text-[#315ea8]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDemoMode(!demoMode)}
              className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                demoMode
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {demoMode ? 'Demo Catalog: ON' : 'Try Demo Catalog'}
            </button>
          </div>
          <div className="mt-3 grid w-full grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-11">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => selectCategory(cat)}
                className={`truncate rounded-full border px-2.5 py-1.5 text-center text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'border-blue-300 bg-blue-50 text-[#315ea8]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                }`}
                title={cat}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      {!showCatalogOnly && (
        <>
          {/* 5 AUTO-SWIPING 3D HERO BANNERS */}
          <HeroBannerCarousel
            isAuthenticated={!!session}
            onSelectFilter={jumpToCatalogWithFilter}
            onSelectGender={selectGender}
            onOpenAuth={onOpenAuth}
          />

          {recentlyViewed.length > 0 && (
            <section className="glass-light rounded-3xl p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <History className="h-5 w-5 text-[#3976df]" />
                <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                  Recently Viewed
                </h2>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {recentlyViewed.slice(0, 10).map((product) => {
                  const color = product.colors?.[0]
                  const size = color?.sizes?.[0]
                  const price = computeDiscountedPrice(
                    size?.amount ?? 0,
                    product.discountPercentage
                  )

                  return (
                    <button
                      key={`recent-${product.id}`}
                      type="button"
                      onClick={() => setInspected({ product, color: color?.color || '' })}
                      className="group flex w-28 shrink-0 flex-col rounded-xl border border-slate-100 bg-white p-2 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md"
                    >
                      <div className="h-20 w-full overflow-hidden rounded-lg bg-slate-50">
                        <ProductArtwork
                          src={color?.images}
                          name={product.name}
                          category={product.category}
                          colorName={color?.color}
                        />
                      </div>
                      <div className="mt-2 w-full min-w-0">
                        <p className="line-clamp-2 min-h-8 whitespace-normal break-words text-[11px] font-semibold leading-4 text-slate-800 group-hover:text-[#3976df]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-xs font-extrabold text-slate-900">
                          {formatINR(price)}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* Show a customer-friendly notice if products could not be loaded */}
          {backendError && !demoMode && (
            <div className="glass-light flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Products are temporarily unavailable</h3>
                  <p className="text-xs text-slate-600">
                    Please try again, or browse our sample collection.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => void loadCatalog()}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={() => setDemoMode(true)}
                  className="rounded-xl bg-[#3976df] px-4 py-2 text-xs font-bold text-white shadow"
                >
                  Browse Sample Products
                </button>
              </div>
            </div>
          )}

      {/* SHELF 1: TRENDING CARDS (6 IN 1 ROW) */}
      {renderShelf(
        'Trending Now',
        'Top Selling',
        trendingList,
        'bg-rose-100 text-rose-700',
        () => jumpToCatalogWithFilter('trending')
      )}

      {/* SMALL PROMO BANNERS BETWEEN TRENDING & NEW PRODUCTS (10% Sale, 30% Sale, On Sale) */}
      <section className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <button
          type="button"
          onClick={() => jumpToCatalogWithFilter('discount10')}
          className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-sky-200/80 bg-gradient-to-r from-[#d9efff] to-[#dce8ff] p-5 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-700">
              Everyday Steals
            </span>
            <h3 className="font-display mt-0.5 text-xl font-extrabold">Flat 10%+ Sale</h3>
            <p className="mt-1 text-xs text-slate-600">Tap to browse 10% & above deals</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/75 backdrop-blur-sm transition-transform group-hover:rotate-12">
            <Percent className="h-6 w-6 text-[#3976df]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => jumpToCatalogWithFilter('discount30')}
          className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-r from-[#e7e5ff] to-[#f1e8ff] p-5 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-violet-700">
              Limited Time Offer
            </span>
            <h3 className="font-display mt-0.5 text-xl font-extrabold">Mega 30% Sale</h3>
            <p className="mt-1 text-xs text-slate-600">Biggest markdowns across styles</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/75 backdrop-blur-sm transition-transform group-hover:rotate-12">
            <Zap className="h-6 w-6 text-violet-500" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => jumpToCatalogWithFilter('sale')}
          className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-blue-200/80 bg-gradient-to-r from-[#d8f1ff] to-[#dceaff] p-5 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-700">
              Curated Clearance
            </span>
            <h3 className="font-display mt-0.5 text-xl font-extrabold">On Sale Picks</h3>
            <p className="mt-1 text-xs text-slate-600">Explore discounted products</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/75 backdrop-blur-sm transition-transform group-hover:rotate-12">
            <Tag className="h-6 w-6 text-[#3976df]" />
          </div>
        </button>
      </section>

      {/* SHELF 2: NEW PRODUCTS (6 IN 1 ROW) */}
      {renderShelf(
        'New Products',
        'Just Arrived',
        newList,
        'bg-emerald-100 text-emerald-700',
        () => jumpToCatalogWithFilter('new')
      )}

      {/* SMALL PROMO BANNERS BETWEEN NEW PRODUCTS & ON SALE / RECENTLY VIEWED */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => jumpToCatalogWithFilter('trending')}
          className="flex items-center justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-100 p-4 text-left shadow-xs transition hover:shadow-md"
        >
          <div>
            <div className="font-mono text-[10px] font-bold text-orange-600">HOT PICKS</div>
            <div className="font-display text-base font-extrabold text-slate-900">Trending</div>
          </div>
          <Flame className="h-6 w-6 text-orange-500" />
        </button>

        <button
          type="button"
          onClick={() => jumpToCatalogWithFilter('new')}
          className="flex items-center justify-between rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-cyan-100 p-4 text-left shadow-xs transition hover:shadow-md"
        >
          <div>
            <div className="font-mono text-[10px] font-bold text-teal-700">FRESH DROP</div>
            <div className="font-display text-base font-extrabold text-slate-900">New Products</div>
          </div>
          <Sparkles className="h-6 w-6 text-teal-600" />
        </button>

        <button
          type="button"
          onClick={() => selectGender('BOYS')}
          className="flex items-center justify-between rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-100 p-4 text-left shadow-xs transition hover:shadow-md"
        >
          <div>
            <div className="font-mono text-[10px] font-bold text-blue-700">JUNIOR EDIT</div>
            <div className="font-display text-base font-extrabold text-slate-900">Boys Collection</div>
          </div>
          <span className="rounded-lg bg-[#3976df] px-2 py-1 font-mono text-[10px] font-bold text-white">
            BOYS
          </span>
        </button>

        <button
          type="button"
          onClick={() => selectGender('GIRLS')}
          className="flex items-center justify-between rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-50 to-rose-100 p-4 text-left shadow-xs transition hover:shadow-md"
        >
          <div>
            <div className="font-mono text-[10px] font-bold text-pink-700">JUNIOR EDIT</div>
            <div className="font-display text-base font-extrabold text-slate-900">Girls Collection</div>
          </div>
          <span className="rounded-lg bg-[#ff4d6d] px-2 py-1 font-mono text-[10px] font-bold text-white">
            GIRLS
          </span>
        </button>
      </section>

      {/* SHELF 3: ON SALE (6 IN 1 ROW) */}
      {renderShelf(
        'On Sale Deals',
        'Save Big',
        saleList,
        'bg-amber-100 text-amber-800',
        () => jumpToCatalogWithFilter('sale')
      )}

        </>
      )}

      {/* FULL FILTERABLE CATALOG (6 CARDS PER ROW) */}
      <section id="catalog-grid" className="glass-light space-y-5 rounded-3xl p-4 sm:p-6">
        {showCatalogOnly && demoMode && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-slate-800">You’re browsing the sample collection</p>
              <p className="mt-1 text-xs text-slate-600">
                It may not include all store categories or products.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className="shrink-0 rounded-lg bg-[#3976df] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#2865c8]"
            >
              Search full catalog
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              {searchKeyword
                ? `Search results for "${searchKeyword}"`
                : selectedCategory
                  ? `${selectedCategory} Collection`
                  : gender !== 'ALL'
                    ? `${gender} Collection`
                    : feed === 'discount30'
                      ? 'Mega 30% Off Deals'
                      : feed === 'discount10'
                        ? '10%+ Off Steals'
                        : feed === 'sale'
                          ? 'All On Sale Products'
                          : feed === 'new'
                            ? 'All New Products'
                            : feed === 'trending'
                              ? 'All Trending Products'
                              : 'All Catalog Products'}
            </h2>
            <p className="text-xs text-slate-500">
              {showCatalogOnly
                ? 'Browse matching products. Scroll down to see more.'
                : '6 products per row · Select a product to explore its details.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!showCatalogOnly &&
              (
                [
                  { id: 'all', label: 'All' },
                  { id: 'trending', label: 'Trending' },
                  { id: 'new', label: 'New Products' },
                  { id: 'sale', label: 'On Sale' },
                  { id: 'discount10', label: '10%+ Sale' },
                  { id: 'discount30', label: '30%+ Sale' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => jumpToCatalogWithFilter(f.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    feed === f.id && !selectedCategory && gender === 'ALL'
                      ? 'bg-[#3976df] text-white shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}

            {searchKeyword && (
              <button
                type="button"
                onClick={onClearSearch}
                className="rounded-xl bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700"
              >
                Clear Search
              </button>
            )}
            {!hasSearch && selectedCategory && (
              <button
                type="button"
                onClick={() => selectCategory(selectedCategory)}
                className="rounded-xl bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700"
              >
                Clear Category
              </button>
            )}
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filtersOpen || Object.keys(productFilters).length > 0
                  ? 'bg-[#3976df] text-white shadow'
                  : 'bg-slate-100 text-slate-700 hover:bg-blue-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {Object.keys(productFilters).length > 0 && ` (${Object.keys(productFilters).length})`}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <form
            onSubmit={applyProductFilters}
            className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Average rating
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={productFilterDraft.averageRating}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, averageRating: event.target.value }))}
                placeholder="Any rating"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Gender
              <select
                value={productFilterDraft.gender}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, gender: event.target.value }))}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              >
                <option value="">All genders</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="BOYS">Boys</option>
                <option value="GIRLS">Girls</option>
                <option value="UNISEX">Unisex</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Sale status
              <select
                value={productFilterDraft.onSale}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, onSale: event.target.value }))}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              >
                <option value="">Any status</option>
                <option value="true">On sale</option>
                <option value="false">Not on sale</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Color
              <input
                value={productFilterDraft.color}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, color: event.target.value }))}
                placeholder="Any color"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Product size
              <input
                value={productFilterDraft.productSize}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, productSize: event.target.value }))}
                placeholder="Any size"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Minimum price
              <input
                type="number"
                min="0"
                step="0.01"
                value={productFilterDraft.minPrice}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, minPrice: event.target.value }))}
                placeholder="No minimum"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Maximum price
              <input
                type="number"
                min="0"
                step="0.01"
                value={productFilterDraft.maxPrice}
                onChange={(event) => setProductFilterDraft((current) => ({ ...current, maxPrice: event.target.value }))}
                placeholder="No maximum"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#3976df]"
              />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                className="rounded-xl bg-[#3976df] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#2865c8]"
              >
                Apply filters
              </button>
              <button
                type="button"
                onClick={clearProductFilters}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                Clear filters
              </button>
              {filterValidationError && (
                <p className="text-xs font-medium text-rose-600" role="alert">{filterValidationError}</p>
              )}
            </div>
          </form>
        )}

        {loading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-display text-lg font-bold text-slate-800">
              {backendError
                ? 'Products are temporarily unavailable'
                : demoMode
                  ? 'No matching sample products found'
                  : 'No matching products found'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {backendError
                ? 'Please try again in a moment.'
                : 'Try a different search or clear the current filters.'}
            </p>
            {backendError && (
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="mt-4 rounded-xl bg-[#3976df] px-4 py-2 text-xs font-bold text-white"
              >
                Try Again
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {products.map((product) => (
              <ProductCard3D
                key={product.id}
                product={product}
                onInspect={(p, color) => setInspected({ product: p, color })}
              />
            ))}
          </div>
        )}

        {backendError && products.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-sm text-slate-600">
            <span>Could not load more products just now.</span>
            <button
              type="button"
              onClick={() => void loadCatalog()}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              Try Again
            </button>
          </div>
        )}

        {hasMore && (
          <div
            ref={loadMoreRef}
            className="flex min-h-10 items-center justify-center gap-2 py-3 text-xs font-medium text-slate-500"
          >
            {loading && (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#3976df]" />
                <span>Loading more products...</span>
              </>
            )}
          </div>
        )}
      </section>

      <ProductDetailModal
        product={inspected?.product || null}
        initialColor={inspected?.color}
        onClose={() => setInspected(null)}
        onProductSelect={(product, color) => setInspected({ product, color })}
        onRecentlyViewedUpdated={handleRecentlyViewedUpdated}
      />
    </div>
  )
}
