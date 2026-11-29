import { useEffect, useState } from 'react'
import { Edit3, Loader2, Save, Trash2, User, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { userApi } from '../../services/api'
import { extractApiError } from '../../services/apiClient'

interface ProfileViewProps {
  onOpenAuth: () => void
}

export function ProfileView({ onOpenAuth }: ProfileViewProps) {
  const { session, profile, refreshProfile, setProfile, deleteAccount } = useAuth()
  const { pushToast } = useStore()

  const [isEditing, setIsEditing] = useState(false)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [stateVal, setStateVal] = useState('')
  const [country, setCountry] = useState('')
  const [img, setImg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (session && !profile) {
      void refreshProfile()
    }
  }, [session, profile, refreshProfile])

  useEffect(() => {
    if (profile) {
      setAddress(profile.address || '')
      setCity(profile.city || '')
      setStateVal(profile.state || '')
      setCountry(profile.country || '')
      setImg(profile.img || '')
    }
  }, [profile])

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-light rounded-3xl p-10">
          <User className="mx-auto h-12 w-12 text-[#2874f0]" />
          <h2 className="font-display mt-4 text-2xl font-extrabold text-slate-900">
            Your Profile
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to view and manage your profile.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#2874f0] px-6 py-3 text-sm font-bold text-white shadow"
          >
            Login Now
          </button>
        </div>
      </div>
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await userApi.updateProfile({
        address,
        city,
        state: stateVal,
        country,
        img,
      })
      setProfile(updated)
      setIsEditing(false)
      pushToast({
        type: 'success',
        title: 'Profile Updated',
        detail: 'Your profile details have been saved.',
      })
    } catch (err) {
      pushToast({ type: 'error', title: 'Update Failed', detail: extractApiError(err) })
    } finally {
      setSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setAddress(profile?.address || '')
    setCity(profile?.city || '')
    setStateVal(profile?.state || '')
    setCountry(profile?.country || '')
    setImg(profile?.img || '')
    setIsEditing(false)
  }

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete your user profile and auth account?')) return
    try {
      await deleteAccount()
      pushToast({ type: 'info', title: 'Account Deleted' })
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete Failed', detail: extractApiError(err) })
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
      {/* User information */}
      <div className="space-y-5 lg:col-span-5">
        <div className="glass-light rounded-3xl p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#2874f0] via-[#6c5ce7] to-[#ff4d6d] font-display text-xl font-extrabold text-white shadow-lg">
              {profile?.img ? (
                <img src={profile.img} alt={session.name} className="h-full w-full object-cover" />
              ) : (
                session.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Hi, {session.name}
              </h2>
              <p className="text-xs text-slate-500">{session.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Profile Details with Explicit Edit Toggle Button */}
      <div className="glass-light rounded-3xl p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              Personal & Shipping Profile
            </h3>
            <p className="text-xs text-slate-500">Manage your personal information and delivery details.</p>
          </div>

          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#2874f0] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-[#1e5eff]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Full Name</label>
              <input
                type="text"
                disabled
                value={profile?.name || session.name}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Phone</label>
              <input
                type="text"
                disabled
                value={profile?.phone_no || '—'}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">City</label>
              <input
                type="text"
                disabled={!isEditing}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bhopal"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                  isEditing
                    ? 'border-[#2874f0]/40 bg-white text-slate-900 focus:border-[#2874f0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">State</label>
              <input
                type="text"
                disabled={!isEditing}
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                placeholder="Madhya Pradesh"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                  isEditing
                    ? 'border-[#2874f0]/40 bg-white text-slate-900 focus:border-[#2874f0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Country</label>
              <input
                type="text"
                disabled={!isEditing}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                  isEditing
                    ? 'border-[#2874f0]/40 bg-white text-slate-900 focus:border-[#2874f0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">Street Address</label>
            <input
              type="text"
              disabled={!isEditing}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 MG Road"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                isEditing
                  ? 'border-[#2874f0]/40 bg-white text-slate-900 focus:border-[#2874f0]'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">Avatar Image URL</label>
            <input
              type="text"
              disabled={!isEditing}
              value={img}
              onChange={(e) => setImg(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                isEditing
                  ? 'border-[#2874f0]/40 bg-white text-slate-900 focus:border-[#2874f0]'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Account
            </button>

            {isEditing && (
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2874f0] to-[#1e5eff] px-6 py-2.5 text-sm font-bold text-white shadow-md hover:opacity-95"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
