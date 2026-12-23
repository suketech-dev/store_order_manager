import type { ToastMessage } from '../types/order';

interface ToastProps {
  toasts: ToastMessage[];
}

const colorMap = {
  success: 'bg-emerald-900 text-white border-emerald-700',
  warning: 'bg-amber-900 text-white border-amber-700',
  error: 'bg-rose-900 text-white border-rose-700',
  info: 'bg-zinc-900 text-white border-zinc-700',
};

export function ToastContainer({ toasts }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs sm:text-sm font-medium view-animate ${colorMap[t.type]}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
