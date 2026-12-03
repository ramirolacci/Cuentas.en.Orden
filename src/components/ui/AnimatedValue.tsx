import { useEffect, useRef, useState } from 'react'
import { formatMoney, type Currency } from '@/lib/money'
import { cn } from '@/lib/utils'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Curva ease-out suave (cubic) para que el conteo desacelere con naturalidad al llegar al final. */
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

function useAnimatedValue(target: number, durationMs: number): number {
  const reduced = prefersReducedMotion()
  const [display, setDisplay] = useState<number>(() => (reduced ? target : 0))
  const fromRef = useRef<number>(reduced ? target : 0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      fromRef.current = target
      setDisplay(target)
      return
    }

    const startValue = fromRef.current
    if (startValue === target) return

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      const eased = easeOutCubic(progress)
      const next = startValue + (target - startValue) * eased

      fromRef.current = next
      setDisplay(next)

      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        fromRef.current = target
        setDisplay(target)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [target, durationMs])

  return display
}

interface AnimatedMoneyProps {
  cents: number
  currency: Currency
  compact?: boolean
  signed?: boolean
  duration?: number
  className?: string
}

/**
 * Monto monetario con animación sutil de conteo incremental.
 * Evita parpadeo de centavos cuando el valor final es entero y `compact` está activo.
 */
export function AnimatedMoney({
  cents,
  currency,
  compact = true,
  signed = false,
  duration = 680,
  className,
}: AnimatedMoneyProps) {
  const animated = useAnimatedValue(cents, duration)
  const keepWholeUnits = compact && cents % 100 === 0
  const displayCents = keepWholeUnits ? Math.round(animated / 100) * 100 : Math.round(animated)

  return (
    <span className={cn('tabular', className)}>
      {formatMoney(displayCents, currency, { compact, signed })}
    </span>
  )
}

interface AnimatedNumberProps {
  value: number
  prefix?: string
  suffix?: string
  locale?: boolean
  duration?: number
  className?: string
}

/** Número entero con animación sutil de conteo incremental (porcentajes, cotizaciones, etc.). */
export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  locale = false,
  duration = 650,
  className,
}: AnimatedNumberProps) {
  const animated = useAnimatedValue(value, duration)
  const rounded = Math.round(animated)
  const formatted = locale ? rounded.toLocaleString('es-AR') : String(rounded)

  return (
    <span className={cn('tabular', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
