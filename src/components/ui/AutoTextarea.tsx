import { useEffect, useId, useRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface AutoTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

/**
 * Textarea de 1 línea inicial que crece automáticamente al hacer saltos de línea
 * o al envolver texto largo.
 */
export function AutoTextarea({ label, error, className, id, value, onChange, ...props }: AutoTextareaProps) {
  const autoId = useId()
  const textareaId = id ?? autoId
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [value])

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-semibold">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={1}
        value={value}
        onChange={onChange}
        className={cn(
          'no-scrollbar min-h-11 max-h-32 w-full resize-none overflow-y-auto rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base leading-relaxed transition-colors placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 md:text-sm',
          error && 'border-expense focus:border-expense focus:ring-expense/20',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-expense">{error}</p>}
    </div>
  )
}
