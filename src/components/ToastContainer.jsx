import { X, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useUniConnect();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        const Icon = isSuccess ? CheckCircle2 : isError ? AlertCircle : Info;
        const accent = isSuccess
          ? 'border-l-emerald-500 text-emerald-600'
          : isError
          ? 'border-l-rose-500 text-rose-600'
          : 'border-l-teal-500 text-teal-600';

        return (
          <div
            key={toast.id}
            className={`toast-enter flex items-start gap-3 rounded-xl border border-slate-200 border-l-4 bg-white p-3.5 shadow-lg ${accent}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {toast.title}
              </p>
              <p className="mt-0.5 text-sm font-medium text-slate-800">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
