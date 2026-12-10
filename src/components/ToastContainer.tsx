import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useGameStore();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed top-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => {
        const styles =
          toast.tone === 'success'
            ? 'border-emerald-500/40 bg-emerald-950/95 text-emerald-100'
            : toast.tone === 'error'
              ? 'border-rose-500/50 bg-rose-950/95 text-rose-100'
              : toast.tone === 'warning'
                ? 'border-amber-500/50 bg-amber-950/95 text-amber-100'
                : 'border-sky-500/40 bg-slate-900/95 text-slate-100';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? XCircle
              : toast.tone === 'warning'
                ? AlertTriangle
                : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3 text-xs shadow-2xl backdrop-blur ${styles}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-bold">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 text-[11px] opacity-85">{toast.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
