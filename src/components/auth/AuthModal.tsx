import { useState } from 'react'
import { KeyRound, Loader2, Lock, Mail, Phone, ShieldCheck, Sparkles, User, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { authApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'
import { TiltCard3D } from '../ui/TiltCard3D'

type AuthMode = 'login' | 'register' | 'forgot'

interface AuthModalProps {
  open: boolean
  onClose: () => void
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { login, register } = useAuth()
  const { pushToast } = useStore()

  const [mode, setMode] = useState<AuthMode>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpDatetime, setOtpDatetime] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  if (!open) return null

  const resetFormState = (nextMode: AuthMode) => {
    setMode(nextMode)
    setError('')
    setOtpSent(false)
    setOtpVerified(false)
    setOtpCode('')
    setOtpDatetime('')
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await login(email.trim(), password)
      pushToast({
        type: 'success',
        title: `Hi, ${session.name}!`,
        detail: 'You are signed in and ready to shop.',
      })
      onClose()
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password'))
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async (purpose: 'register' | 'forgot') => {
    if (!email.trim()) {
      setError('Please enter your email first.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res =
        purpose === 'register'
          ? await authApi.sendOtp(email.trim())
          : await authApi.forgotPassword(email.trim())
      setOtpDatetime(res.datetime)
      setOtpSent(true)
      pushToast({
        type: 'info',
        title: 'OTP Dispatched',
        detail: `Check ${res.email} — valid for 5 minutes.`,
      })
    } catch (err) {
      setError(extractApiError(err, 'Unable to send OTP'))
    } finally {
      setLoading(false)
    }
  }

  const handleValidateOtp = async () => {
    if (!otpCode.trim() || !otpDatetime) {
      setError('Enter the 6-digit OTP sent to your email.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await authApi.validateOtp({
        email: email.trim(),
        otp: otpCode.trim(),
        datetime: otpDatetime,
      })
      setOtpVerified(true)
      pushToast({ type: 'success', title: 'OTP Verified', detail: 'Email verified.' })
    } catch (err) {
      setError(extractApiError(err, 'Invalid or expired OTP'))
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({
        email: email.trim(),
        name: name.trim(),
        phone_no: phone.trim(),
        password,
      })
      const session = await login(email.trim(), password)
      pushToast({
        type: 'success',
        title: `Welcome, ${session.name}!`,
        detail: 'Your account is ready. Happy shopping!',
      })
      onClose()
    } catch (err) {
      setError(extractApiError(err, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otpVerified) {
      setError('Please verify your OTP first.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await authApi.resetPassword({
        email: email.trim(),
        newPassword: password,
        confirmPassword,
      })
      pushToast({ type: 'success', title: 'Password Updated', detail: 'Sign in now.' })
      resetFormState('login')
    } catch (err) {
      setError(extractApiError(err, 'Unable to reset password'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <TiltCard3D intensity={5}>
          <div className="glass-light relative overflow-hidden rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 rounded-full border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure account access
              </div>
              <h2 className="font-display mt-3 text-2xl font-extrabold text-slate-900">
                {mode === 'login' && 'Welcome Back'}
                {mode === 'register' && 'Create Account'}
                {mode === 'forgot' && 'Reset Password'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'login' &&
                  'Sign in to continue shopping and manage your orders.'}
                {mode === 'register' &&
                  'Create an account to save your details and track your purchases.'}
                {mode === 'forgot' && 'Verify your email OTP to set a new password.'}
              </p>
            </div>

            <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {(['login', 'register', 'forgot'] as AuthMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => resetFormState(m)}
                  className={`rounded-lg py-1.5 text-xs font-bold capitalize transition ${
                    mode === m ? 'bg-[#3976df] text-white shadow' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m === 'forgot' ? 'Reset' : m}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-[#3976df] focus-within:bg-white">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Password</label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-[#3976df] focus-within:bg-white">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="shimmer-btn relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#3976df] py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-[#2865c8] disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  <span>{loading ? 'Signing In...' : 'Login & Start Refresh Session'}</span>
                </button>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={(e) => void handleRegister(e)} className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Name</label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <User className="h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Harsh"
                        className="w-full bg-transparent text-sm text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Phone</label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full bg-transparent text-sm text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
                  <div className="flex gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <Mail className="h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-transparent text-sm text-slate-900 outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleSendOtp('register')}
                      className="rounded-xl bg-blue-50 px-3 text-xs font-bold text-[#3976df] hover:bg-blue-100"
                    >
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {otpSent && !otpVerified && (
                  <div className="flex gap-2 rounded-xl border border-blue-200 bg-blue-50 p-2.5">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="flex-1 bg-transparent font-mono text-sm text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleValidateOtp()}
                      className="rounded-lg bg-[#3976df] px-3 py-1 text-xs font-bold text-white"
                    >
                      Verify
                    </button>
                  </div>
                )}

                {otpVerified && (
                  <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                    Email OTP verified!
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Password</label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="shimmer-btn relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#3976df] py-3 text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Create Account & Auto-Sign In</span>
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={(e) => void handleResetPassword(e)} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Registered Email
                  </label>
                  <div className="flex gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <Mail className="h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-transparent text-sm text-slate-900 outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleSendOtp('forgot')}
                      className="rounded-xl bg-blue-50 px-3 text-xs font-bold text-[#3976df]"
                    >
                      Get OTP
                    </button>
                  </div>
                </div>

                {otpSent && !otpVerified && (
                  <div className="flex gap-2 rounded-xl border border-blue-200 bg-blue-50 p-2.5">
                    <KeyRound className="h-4 w-4 self-center text-[#3976df]" />
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="6-digit OTP"
                      className="flex-1 bg-transparent font-mono text-sm text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleValidateOtp()}
                      className="rounded-lg bg-[#3976df] px-3 py-1 text-xs font-bold text-white"
                    >
                      Validate
                    </button>
                  </div>
                )}

                {otpVerified && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        New Password
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-xl bg-[#3976df] py-3 text-sm font-extrabold text-white"
                    >
                      Update Password
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </TiltCard3D>
      </div>
    </div>
  )
}
