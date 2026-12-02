import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, hint, className, id, ...props }, ref) => {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold">
          {label}
          {props.required && <span className="ml-0.5 text-expense" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${inputId}-msg` : undefined}
        className={cn(
          'h-12 w-full rounded-xl border border-border bg-surface px-4 text-[15px] transition-colors placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
          error && 'border-expense focus:border-expense focus:ring-expense/20',
          className,
        )}
        {...props}
      />
      {(error || hint) && (
        <p id={`${inputId}-msg`} className={cn('text-xs', error ? 'text-expense' : 'text-muted-foreground')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
})
Input.displayName = 'Input'
