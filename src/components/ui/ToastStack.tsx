import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useStore } from '../../context/StoreContext'

export function ToastStack() {
  const { toasts, dismissToast } = useStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : toast.type === 'error' ? (
            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
          ) : (
            <Info className="h-5 w-5 shrink-0 text-[#3976df]" />
          )

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
          >
            {icon}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-slate-900">{toast.title}</p>
              {toast.detail && <p className="mt-0.5 text-[11px] text-slate-600">{toast.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
