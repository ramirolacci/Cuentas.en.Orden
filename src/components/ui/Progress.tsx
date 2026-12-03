import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface ProgressProps {
  value: number
  max: number
  className?: string
  label?: string
  /** Color personalizado para el relleno (CSS color o variable). Si se omite, usa semáforo de presupuesto. */
  barColor?: string
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Barra de progreso con animación sutil de relleno al aparecer y al cambiar el porcentaje.
 * Por defecto usa semáforo de presupuesto: Pine Teal → Sunflower (80%) → rojo (100%).
 */
export function Progress({ value, max, className, label, barColor }: ProgressProps) {
  const pct = max > 0 ? Math.max(0, (value / max) * 100) : 0
  const targetWidth = Math.min(pct, 100)
  const [renderedWidth, setRenderedWidth] = useState<number>(() => (prefersReducedMotion() ? targetWidth : 0))

  useEffect(() => {
    if (prefersReducedMotion()) {
      setRenderedWidth(targetWidth)
      return
    }
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setRenderedWidth(targetWidth)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [targetWidth])

  const semanticColor = pct >= 100 ? 'bg-expense' : pct >= 80 ? 'bg-accent' : 'bg-brand'

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-muted', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width]',
          !barColor && semanticColor,
        )}
        style={{
          width: `${renderedWidth}%`,
          ...(barColor ? { backgroundColor: barColor } : undefined),
        }}
      />
    </div>
  )
}
