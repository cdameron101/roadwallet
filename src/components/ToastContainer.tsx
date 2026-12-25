/**
 * @file src/components/ToastContainer.tsx
 * @description Accessible bottom-right notification stack providing crisp feedback
 * when travelers or expenses are added, edited, deleted, exported, or reset.
 */

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastNotification } from '../types/roadwallet';

interface ToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm lg:bottom-6 lg:right-6 pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0" aria-hidden="true" />
          ) : toast.type === 'error' || toast.type === 'warning' ? (
            <AlertCircle className="w-4.5 h-4.5 text-rose-400 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="w-4.5 h-4.5 text-sky-300 shrink-0" aria-hidden="true" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto animate-toast-in flex items-start gap-3 rounded-xl bg-[#0f1e36] text-white px-4 py-3 shadow-lg border border-white/10"
          >
            <span className="mt-0.5">{icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
              {toast.detail ? (
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">{toast.detail}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
