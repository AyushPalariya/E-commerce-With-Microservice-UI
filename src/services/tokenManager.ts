import axios from 'axios'
import type { AuthSession, LoginResponse, UserRole } from '../types/api'

const SESSION_HINT_KEY = 'aetheria_session_hint'
const RFT_FALLBACK_KEY = 'aetheria_rft_backup'
const CHANNEL_NAME = 'aetheria_auth_channel'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

interface JwtPayload {
  sub?: string
  exp?: number
  role?: UserRole
  id?: number
  type?: string
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json) as JwtPayload
  } catch {
    return null
  }
}

type Listener = (session: AuthSession | null, eventLabel?: string) => void

class TokenManager {
  private session: AuthSession | null = null
  private refreshPromise: Promise<AuthSession | null> | null = null
  private refreshTimer: number | null = null
  private listeners = new Set<Listener>()
  private channel: BroadcastChannel | null = null

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (ev) => {
        const msg = ev.data as { type: string; session?: AuthSession | null; label?: string }
        if (msg.type === 'SESSION_UPDATED' && msg.session) {
          this.session = msg.session
          this.scheduleProactiveRefresh(msg.session)
          this.emit(msg.label || 'Synced across tabs')
        } else if (msg.type === 'SESSION_CLEARED') {
          this.clearLocalState(false)
          this.emit('Signed out in another tab')
        }
      }
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(label?: string) {
    this.listeners.forEach((fn) => fn(this.session, label))
  }

  getSession(): AuthSession | null {
    return this.session
  }

  getAccessToken(): string | null {
    return this.session?.accessToken ?? null
  }

  hasSessionHint(): boolean {
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1' || !!localStorage.getItem(RFT_FALLBACK_KEY)
    } catch {
      return false
    }
  }

  setFromLoginResponse(res: LoginResponse, isRefresh = false, label?: string): AuthSession {
    const accessPayload = decodeJwtPayload(res.accessToken)
    const refreshPayload = res.refreshToken ? decodeJwtPayload(res.refreshToken) : null

    const now = Date.now()
    const accessExpiresAt = accessPayload?.exp ? accessPayload.exp * 1000 : now + 10 * 60 * 1000
    const refreshExpiresAt = refreshPayload?.exp ? refreshPayload.exp * 1000 : now + 200 * 60 * 1000

    const next: AuthSession = {
      id: res.id,
      name: res.name,
      email: res.email,
      role: res.role,
      accessToken: res.accessToken,
      accessExpiresAt,
      refreshExpiresAt,
      lastRefreshedAt: now,
      refreshCount: isRefresh ? (this.session?.refreshCount ?? 0) + 1 : 0,
    }

    this.session = next
    try {
      localStorage.setItem(SESSION_HINT_KEY, '1')
      if (res.refreshToken) {
        localStorage.setItem(RFT_FALLBACK_KEY, res.refreshToken)
      }
    } catch {
      // Ignore storage quota errors
    }

    this.scheduleProactiveRefresh(next)
    this.channel?.postMessage({ type: 'SESSION_UPDATED', session: next, label })
    this.emit(label || (isRefresh ? 'Access token silently rotated' : 'Signed in'))
    return next
  }

  clearLocalState(broadcast = true) {
    if (this.refreshTimer !== null) {
      window.clearTimeout(this.refreshTimer)
      this.refreshTimer = null
    }
    this.session = null
    try {
      localStorage.removeItem(SESSION_HINT_KEY)
      localStorage.removeItem(RFT_FALLBACK_KEY)
    } catch {
      // Ignore storage errors
    }
    if (broadcast) {
      this.channel?.postMessage({ type: 'SESSION_CLEARED' })
    }
    this.emit('Session cleared')
  }

  private scheduleProactiveRefresh(session: AuthSession) {
    if (this.refreshTimer !== null) {
      window.clearTimeout(this.refreshTimer)
      this.refreshTimer = null
    }
    const msRemaining = session.accessExpiresAt - Date.now()
    // Refresh 45s before expiry, or at 70% of remaining TTL if TTL is very short
    const leadMs = Math.min(45_000, Math.max(5_000, msRemaining * 0.25))
    const delay = Math.max(4_000, msRemaining - leadMs)

    this.refreshTimer = window.setTimeout(() => {
      void this.refreshAccessToken('Proactive background rotation')
    }, delay)
  }

  /**
   * Single-flight refresh token rotation:
   * 1) Primary: POST /auth/refresh with HttpOnly cookie (`withCredentials: true`, empty body)
   * 2) Fallback: If cookie wasn't stored/sent (e.g. strict browser or non-localhost origin),
   *    retry once using the stored refresh token string as text/plain body (supported by AuthController).
   */
  async refreshAccessToken(reason = 'Silent token refresh'): Promise<AuthSession | null> {
    if (this.refreshPromise) {
      return this.refreshPromise
    }

    this.refreshPromise = (async () => {
      try {
        // Attempt 1: HttpOnly cookie (standard, zero JS token exposure in transit)
        const response = await axios.post<LoginResponse>(
          `${API_BASE}/auth/refresh`,
          undefined,
          {
            withCredentials: true,
            timeout: 10_000,
          }
        )
        return this.setFromLoginResponse(response.data, true, reason)
      } catch (cookieErr) {
        // Attempt 2: Fallback token body if cookie wasn't persisted by the environment
        const fallbackToken = (() => {
          try {
            return localStorage.getItem(RFT_FALLBACK_KEY)
          } catch {
            return null
          }
        })()

        if (fallbackToken) {
          try {
            const fallbackRes = await axios.post<LoginResponse>(
              `${API_BASE}/auth/refresh`,
              fallbackToken,
              {
                withCredentials: true,
                headers: { 'Content-Type': 'text/plain' },
                timeout: 10_000,
              }
            )
            return this.setFromLoginResponse(fallbackRes.data, true, `${reason} (token fallback)`)
          } catch {
            this.clearLocalState(true)
            return null
          }
        }

        // Only clear session hint on 401/403 (invalid/expired refresh token). Keep hint on network outage.
        if (axios.isAxiosError(cookieErr) && cookieErr.response && [401, 403].includes(cookieErr.response.status)) {
          this.clearLocalState(true)
        }
        return null
      } finally {
        this.refreshPromise = null
      }
    })()

    return this.refreshPromise
  }
}

export const tokenManager = new TokenManager()
