import { apiClient } from './apiClient'
import type {
  InventoryDto,
  InventoryUpdateItem,
  LoginResponse,
  OrderPlace,
  PageResponse,
  PaymentResponseDto,
  Product,
  ProductFilters,
  ReservationEntity,
  UserProfile,
  UserRegistrationRequest,
} from '../types/api'

export const authApi = {
  sendOtp: async (email: string) => {
    const { data } = await apiClient.post<{ email: string; datetime: string }>('/auth/send-otp', { email })
    return data
  },

  validateOtp: async (payload: { email: string; otp: string; datetime: string }) => {
    const { data } = await apiClient.post<Record<string, string>>('/auth/valid-otp', payload)
    return data
  },

  register: async (payload: UserRegistrationRequest) => {
    const { data } = await apiClient.post('/auth/user/register', payload)
    return data
  },

  login: async (email: string, password: string) => {
    const { data } = await apiClient.post<LoginResponse>('/auth/user/login', { email, password })
    return data
  },

  logout: async () => {
    await apiClient.post('/auth/logout')
  },

  forgotPassword: async (email: string) => {
    const { data } = await apiClient.post<{ email: string; datetime: string }>('/auth/forgotPassword', { email })
    return data
  },

  resetPassword: async (payload: { email: string; newPassword: string; confirmPassword: string }) => {
    const { data } = await apiClient.patch<Record<string, string>>('/auth/password-reset', payload)
    return data
  },
}

export const productApi = {
  getAll: async (page = 0, size = 12, filters: ProductFilters = {}) => {
    const params: Record<string, string | number | boolean> = { page, size }
    for (const [key, value] of Object.entries(filters)) {
      if (value === undefined || value === null) continue
      if (typeof value === 'string') {
        if (value.trim()) params[key] = value.trim()
        continue
      }
      params[key] = value
    }

    const { data } = await apiClient.get<PageResponse<Product>>('/products/getAll', { params })
    return data
  },

  getById: async (id: number) => {
    const { data } = await apiClient.get<Product>(`/products/get/${id}`)
    return data
  },

  newProducts: async (page = 0, size = 12) => {
    const { data } = await apiClient.get<PageResponse<Product>>('/home/newProducts', { params: { page, size } })
    return data
  },

  saleProducts: async (page = 0, size = 12) => {
    const { data } = await apiClient.get<PageResponse<Product>>('/home/sale', { params: { page, size } })
    return data
  },

  trending: async (page = 0, size = 12) => {
    const { data } = await apiClient.get<PageResponse<Product>>('/home/trending', { params: { page, size } })
    return data
  },

  categories: async () => {
    const { data } = await apiClient.get<string[]>('/home/categories')
    return data
  },

  byCategory: async (category: string, page = 0, size = 12) => {
    const { data } = await apiClient.get<PageResponse<Product>>(
      `/home/category/${encodeURIComponent(category)}`,
      { params: { page, size } }
    )
    return data
  },

  byGender: async (gender: string, page = 0, size = 12) => {
    const { data } = await apiClient.get<PageResponse<Product>>('/home/gender-category', {
      params: { gender, page, size },
    })
    return data
  },

  getRecentlyViewed: async () => {
    const { data } = await apiClient.get<Product[]>('/home/recently-viewed')
    return data
  },

  addRecentlyViewed: async (productId: number) => {
    const { data } = await apiClient.post<Product[]>(`/home/recently-viewed/${productId}`)
    return data
  },

  // Admin product actions
  addProducts: async (products: Omit<Product, 'id' | 'onSale'>[]) => {
    const { data } = await apiClient.post<Product[]>('/products/add', products)
    return data
  },

  updateProduct: async (id: number, fields: Record<string, unknown>) => {
    const { data } = await apiClient.patch<Product>(`/products/update/${id}`, fields)
    return data
  },

  deleteProducts: async (ids: number[]) => {
    const { data } = await apiClient.delete<Record<string, string>>('/products/delete', { data: ids })
    return data
  },

  clearCache: async () => {
    await apiClient.get('/products/deleteCache')
  },
}

export const userApi = {
  getMe: async () => {
    const { data } = await apiClient.get<UserProfile>('/user/me')
    return data
  },

  updateProfile: async (fields: Partial<Pick<UserProfile, 'address' | 'img' | 'state' | 'city' | 'country'>>) => {
    const { data } = await apiClient.patch<UserProfile>('/user/update', fields)
    return data
  },

  deleteAccount: async () => {
    await apiClient.delete('/user/delete')
  },

  getAllProfiles: async () => {
    const { data } = await apiClient.get<UserProfile[]>('/user/getAllProfile')
    return data
  },
}

export const orderApi = {
  placeOrder: async (order: OrderPlace) => {
    const { data } = await apiClient.post<OrderPlace>('/order/place', order)
    return data
  },

  getMyOrders: async () => {
    const { data: firstPage } = await apiClient.get<OrderPlace[] | PageResponse<OrderPlace>>(
      '/order/my-orders',
      { params: { page: 0, size: 100 } }
    )
    if (Array.isArray(firstPage)) return firstPage
    if (!Array.isArray(firstPage.content) || !Number.isInteger(firstPage.totalPages)) {
      throw new Error('Unexpected response while loading your orders')
    }

    const pages = [firstPage]
    for (let start = 1; start < firstPage.totalPages; start += 4) {
      const pageNumbers = Array.from(
        { length: Math.min(4, firstPage.totalPages - start) },
        (_, index) => start + index
      )
      const responses = await Promise.all(
        pageNumbers.map((page) =>
          apiClient.get<PageResponse<OrderPlace>>('/order/my-orders', {
            params: { page, size: 100 },
          })
        )
      )
      for (const response of responses) {
        if (!Array.isArray(response.data.content)) {
          throw new Error('Unexpected response while loading your orders')
        }
        pages.push(response.data)
      }
    }

    return pages.flatMap((page) => page.content)
  },

  deleteOrder: async (orderId: number) => {
    await apiClient.delete(`/order/delete/${orderId}`)
  },

  getAllOrders: async () => {
    const { data } = await apiClient.get<OrderPlace[]>('/order/getAllOrders')
    return data
  },
}

export const paymentApi = {
  initiate: async (orderId: number) => {
    const { data } = await apiClient.get<PaymentResponseDto>(`/payment/initiate/${orderId}`)
    return data
  },
}

export const inventoryApi = {
  getAllStocks: async () => {
    const { data } = await apiClient.get<InventoryDto[]>('/inventory/stocks')
    return data
  },

  getStockByProduct: async (productId: number) => {
    const { data } = await apiClient.post<InventoryDto>(`/inventory/stock/${productId}`)
    return data
  },

  addInventory: async (items: InventoryDto[]) => {
    const { data } = await apiClient.post<InventoryDto[]>('/inventory/add', items)
    return data
  },

  updateInventory: async (items: InventoryUpdateItem[]) => {
    const { data } = await apiClient.patch<InventoryDto[]>('/inventory/update', items)
    return data
  },

  getReserved: async () => {
    const { data } = await apiClient.get<ReservationEntity[]>('/inventory/reserved')
    return data
  },

  getReleased: async () => {
    const { data } = await apiClient.get<ReservationEntity[]>('/inventory/released')
    return data
  },

  getConfirmed: async () => {
    const { data } = await apiClient.get<ReservationEntity[]>('/inventory/confirmed')
    return data
  },
}
