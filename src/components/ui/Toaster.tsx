import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useToastStore } from '@/stores/toast'
import { cn } from '@/lib/utils'

export function Toaster() {
  const { items, dismiss } = useToastStore()
  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg backdrop-blur animate-fade-up',
            item.tone === 'success' && 'border-income/30 bg-surface text-foreground',
            item.tone === 'error' && 'border-expense/40 bg-expense text-white',
            item.tone === 'info' && 'border-brand/30 bg-surface text-foreground',
          )}
        >
          {item.tone === 'success' && <CheckCircle2 className="size-4 shrink-0 text-income" />}
          {item.tone === 'error' && <AlertCircle className="size-4 shrink-0 text-white" />}
          {item.tone === 'info' && <Info className="size-4 shrink-0 text-brand" />}
          <span className="flex-1">{item.message}</span>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Cerrar notificación"
            className="opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
