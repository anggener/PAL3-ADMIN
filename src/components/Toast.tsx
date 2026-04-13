import { useStore } from '../store';

export default function ToastContainer() {
  const { toasts, removeToast } = useStore();
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map(t => (
        <div
          key={t.id}
          onClick={() => removeToast(t.id)}
          className={`flex items-center gap-3 px-4 py-3 bg-white rounded shadow-lg border-l-4 cursor-pointer min-w-[260px] text-sm
            ${t.variant === 'success' ? 'border-green-500' : 'border-red-500'}`}
        >
          <span className={t.variant === 'success' ? 'text-green-600' : 'text-red-600'}>
            {t.variant === 'success' ? '✓' : '✕'}
          </span>
          <span className="text-gray-700">{t.message}</span>
        </div>
      ))}
    </div>
  );
}
