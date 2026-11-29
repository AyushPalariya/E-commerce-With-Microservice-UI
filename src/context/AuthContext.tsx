import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { authApi, userApi } from '../services/api'
import { extractApiError } from '../services/apiClient'
import { tokenManager } from '../services/tokenManager'
import type { AuthSession, UserProfile, UserRegistrationRequest } from '../types/api'

interface AuthContextValue {
  session: AuthSession | null
  profile: UserProfile | null
  isBootstrapping: boolean
  lastAuthEvent: string | null
  login: (email: string, password: string) => Promise<AuthSession>
  register: (payload: UserRegistrationRequest) => Promise<void>
  logout: () => Promise<void>
  manualRefresh: () => Promise<boolean>
  refreshProfile: () => Promise<void>
  setProfile: (profile: UserProfile | null) => void
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => tokenManager.getSession())
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => tokenManager.hasSessionHint())
  const [lastAuthEvent, setLastAuthEvent] = useState<string | null>(null)

  const refreshProfile = useCallback(async () => {
    if (!tokenManager.getAccessToken()) {
      setProfile(null)
      return
    }
    try {
      const me = await userApi.getMe()
      setProfile(me)
    } catch {
      // Profile fetch might fail if UserService is offline; keep session active
    }
  }, [])

  useEffect(() => {
    const unsub = tokenManager.subscribe((nextSession, label) => {
      setSession(nextSession)
      if (label) setLastAuthEvent(label)
      if (!nextSession) {
        setProfile(null)
      }
    })
    return unsub
  }, [])

  // Silent bootstrap via Refresh Token on initial app mount (zero re-login!)
  useEffect(() => {
    let active = true
    async function bootstrap() {
      if (!tokenManager.hasSessionHint()) {
        setIsBootstrapping(false)
        return
      }
      const restored = await tokenManager.refreshAccessToken('Session restored automatically via Refresh Token')
      if (!active) return
      if (restored) {
        setSession(restored)
        await refreshProfile()
      }
      if (active) setIsBootstrapping(false)
    }
    void bootstrap()
    return () => {
      active = false
    }
  }, [refreshProfile])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login(email, password)
      const next = tokenManager.setFromLoginResponse(res, false, 'Authenticated with Refresh Cookie')
      setSession(next)
      await refreshProfile()
      return next
    },
    [refreshProfile]
  )

  const register = useCallback(async (payload: UserRegistrationRequest) => {
    await authApi.register(payload)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Even if cookie already expired server-side, clear local state
    } finally {
      tokenManager.clearLocalState(true)
      setSession(null)
      setProfile(null)
    }
  }, [])

  const manualRefresh = useCallback(async () => {
    const res = await tokenManager.refreshAccessToken('Manual Refresh Token rotation')
    if (res) {
      await refreshProfile()
      return true
    }
    return false
  }, [refreshProfile])

  const deleteAccount = useCallback(async () => {
    try {
      await userApi.deleteAccount()
      tokenManager.clearLocalState(true)
      setSession(null)
      setProfile(null)
    } catch (err) {
      throw new Error(extractApiError(err, 'Failed to delete account'))
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        isBootstrapping,
        lastAuthEvent,
        login,
        register,
        logout,
        manualRefresh,
        refreshProfile,
        setProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
