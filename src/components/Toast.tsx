import type { ToastMessage } from '../types/order';

interface ToastProps {
  toasts: ToastMessage[];
}

const colorMap = {
  success: 'bg-[#5b9e4d] text-[#ffffff] border-[#4e8a41]',
  warning: 'bg-[#e37151] text-[#ffffff] border-[#de5833]',
  error: 'bg-[#de5833] text-[#ffffff] border-[#c44825]',
  info: 'bg-[#4495d4] text-[#ffffff] border-[#357db5]',
};

export function ToastContainer({ toasts }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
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
