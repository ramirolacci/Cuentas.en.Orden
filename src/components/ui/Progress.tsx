import { cn } from '@/lib/utils'

interface ProgressProps {
  value: number
  max: number
  className?: string
  label?: string
}

/** Barra de progreso de presupuesto: Pine Teal → Sunflower (80%) → rojo (100%). */
export function Progress({ value, max, className, label }: ProgressProps) {
  const pct = max > 0 ? (value / max) * 100 : 0
  const color = pct >= 100 ? 'bg-expense' : pct >= 80 ? 'bg-accent' : 'bg-brand'
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-muted', className)}
    >
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  )
}
