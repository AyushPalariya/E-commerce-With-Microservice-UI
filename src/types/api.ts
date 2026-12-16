export type UserRole = 'ROLE_USER' | 'ROLE_ADMIN'

export type ProductGender = 'MALE' | 'FEMALE' | 'UNISEX' | 'BOYS' | 'GIRLS'

export interface LoginResponse {
  id: number
  name: string
  accessToken: string
  refreshToken: string
  email: string
  role: UserRole
}

export interface AuthSession {
  id: number
  name: string
  email: string
  role: UserRole
  accessToken: string
  accessExpiresAt: number
  refreshExpiresAt: number | null
  lastRefreshedAt: number
  refreshCount: number
}

export interface UserRegistrationRequest {
  email: string
  name: string
  phone_no: string
  password: string
}

export interface UserProfile {
  id: number
  name: string
  email: string
  phone_no: string
  country?: string | null
  state?: string | null
  city?: string | null
  img?: string | null
  address?: string | null
}

export interface SizeDto {
  sizeId?: number
  size: string
  amount: number
}

export interface ColorDto {
  colorId?: number
  color: string
  colorOrderSequence?: number
  images: string
  sizes: SizeDto[]
}

export interface Product {
  id: number
  category: string
  description: string
  name: string
  colors: ColorDto[]
  avgRating?: number
  gender: ProductGender | string
  discountPercentage?: number
  onSale?: boolean
}

export interface ProductFilters {
  search?: string
  averageRating?: number
  gender?: string
  onSale?: boolean
  color?: string
  product_size?: string
  minPrice?: number
  maxPrice?: number
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export interface CartItem {
  key: string
  productId: number
  name: string
  category: string
  color: string
  size: string
  unitPrice: number
  originalPrice: number
  discountPercentage: number
  quantity: number
  image: string
}

export interface OrderItemDto {
  id?: number
  product_id: number
  product_name?: string
  quantities: number
  subAmount?: number
  perAmount?: number
  color: string
  size: string
}

export interface OrderPlace {
  orderId?: number
  userId?: number
  userEmail?: string
  name: string
  totalAmount?: number
  status?: string
  datetime?: string
  items: OrderItemDto[]
}

export interface PaymentResponseDto {
  raz_order_id: string
  totalAmount: number
  keyId: string
}

export interface InventorySizeDto {
  sizeId?: number
  size: string
  totalQuantity: number
}

export interface InventoryColorDto {
  colorId?: number
  color: string
  images?: string
  sizes: InventorySizeDto[]
}

export interface InventoryDto {
  id?: number
  name: string
  productId: number
  gender: string
  colors: InventoryColorDto[]
}

export interface InventoryUpdateItem {
  productId: number
  quantities: number
  size: string
  color: string
}

export interface ReservationEntity {
  id?: number
  orderId?: number
  productId?: number
  color?: string
  size?: string
  quantity?: number
  status?: string
  createdAt?: string
  expiresAt?: string
}

export interface ApiErrorBody {
  error?: string
  message?: string
  status?: string | number
  path?: string
  timestamp?: string
}
