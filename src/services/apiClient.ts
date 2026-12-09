import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { tokenManager } from './tokenManager'
import type { ApiErrorBody } from '../types/api'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export function resolveApiResourceUrl(resourceUrl: string) {
  if (!resourceUrl || /^(https?:)?\/\//i.test(resourceUrl) || /^(data|blob):/i.test(resourceUrl)) {
    return resourceUrl
  }
  return `${API_BASE.replace(/\/$/, '')}/${resourceUrl.replace(/^\//, '')}`
}

const PUBLIC_AUTH_PATHS = [
  '/auth/user/login',
  '/auth/user/register',
  '/auth/send-otp',
  '/auth/valid-otp',
  '/auth/forgotPassword',
  '/auth/password-reset',
  '/auth/refresh',
]

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

export const apiClient = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const url = config.url || ''
  const isPublicAuth = PUBLIC_AUTH_PATHS.some((p) => url.startsWith(p))
  if (!isPublicAuth) {
    const token = tokenManager.getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const originalRequest = error.config as RetryableConfig | undefined
    const status = error.response?.status
    const url = originalRequest?.url || ''
    const isAuthRoute = PUBLIC_AUTH_PATHS.some((p) => url.startsWith(p)) || url.startsWith('/auth/logout')

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true
      const refreshed = await tokenManager.refreshAccessToken('Auto-recovered from 401 expiry')
      if (refreshed?.accessToken) {
        originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`
        return apiClient(originalRequest)
      }
    }

    return Promise.reject(error)
  }
)

export function extractApiError(err: unknown, fallback = 'Request failed'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiErrorBody | string | undefined
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      return data.message || data.error || fallback
    }
    if (err.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
    if (!err.response) return 'Unable to connect right now. Please try again later.'
  }
  if (err instanceof Error) return err.message
  return fallback
}
