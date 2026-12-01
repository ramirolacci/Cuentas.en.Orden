import { cn } from '@/lib/utils'
import { formatMoney, type Currency } from '@/lib/money'

interface AmountProps {
  cents: number
  currency?: Currency
  /** Colorea según tipo: ingreso verde, gasto rojo. */
  tone?: 'income' | 'expense' | 'neutral'
  compact?: boolean
  className?: string
}

/** Muestra un monto con formato argentino y números tabulares. */
export function Amount({ cents, currency = 'ARS', tone = 'neutral', compact = true, className }: AmountProps) {
  const display = tone === 'expense' ? -Math.abs(cents) : cents
  return (
    <span
      className={cn(
        'tabular whitespace-nowrap font-semibold',
        tone === 'income' && 'text-income',
        tone === 'expense' && 'text-foreground',
        className,
      )}
    >
      {formatMoney(display, currency, { compact, signed: tone === 'income' })}
    </span>
  )
}
