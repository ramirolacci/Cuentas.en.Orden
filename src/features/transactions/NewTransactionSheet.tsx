import { useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CategoryIcon } from '@/components/CategoryIcon'
import { DEFAULT_CATEGORIES } from '@/lib/categories'
import { formatMoney, parseMoneyInput } from '@/lib/money'
import { cn } from '@/lib/utils'

type TxType = 'expense' | 'income' | 'transfer'

const TYPES: { value: TxType; label: string }[] = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
  { value: 'transfer', label: 'Transferencia' },
]

interface Props {
  open: boolean
  onClose: () => void
}

/**
 * Carga rápida de movimientos. Objetivo de UX: menos de 5 segundos.
 * Fase 0: interfaz completa; el guardado real se conecta en la Fase 1.
 */
export function NewTransactionSheet({ open, onClose }: Props) {
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState('')
  const [categoryKey, setCategoryKey] = useState<string | null>(null)

  const cents = parseMoneyInput(amount)
  const categories = DEFAULT_CATEGORIES.filter((c) => c.kind === (type === 'income' ? 'income' : 'expense'))

  return (
    <Sheet open={open} onClose={onClose} title="Nuevo movimiento">
      {/* Tipo */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
        {TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => {
              setType(t.value)
              setCategoryKey(null)
            }}
            className={cn(
              'h-9 rounded-lg text-sm font-semibold transition-all',
              type === t.value ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Monto */}
      <div className="py-6 text-center">
        <label htmlFor="amount" className="text-sm font-medium text-muted-foreground">
          Monto
        </label>
        <div className="mt-1 flex items-center justify-center gap-1">
          <span className="text-3xl font-bold text-muted-foreground">$</span>
          <input
            id="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={cn(
              'tabular w-full max-w-[240px] bg-transparent text-center text-5xl font-extrabold tracking-tight outline-none placeholder:text-border',
              type === 'income' && 'text-income',
            )}
          />
        </div>
        {cents !== null && cents > 0 && (
          <p className="mt-1 text-sm text-muted-foreground tabular">{formatMoney(cents, 'ARS')}</p>
        )}
      </div>

      {/* Categoría */}
      {type !== 'transfer' ? (
        <>
          <p className="mb-2 text-sm font-semibold">Categoría</p>
          <div className="grid grid-cols-4 gap-2">
            {categories.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategoryKey(c.key)}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 transition-all active:scale-95',
                  categoryKey === c.key ? 'border-brand bg-brand-soft/50' : 'border-transparent hover:bg-surface-muted',
                )}
              >
                <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                <span className="line-clamp-2 text-center text-[11px] font-medium leading-tight">{c.name}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="rounded-xl bg-surface-muted p-4 text-sm text-muted-foreground">
          Las transferencias entre cuentas (ej. del banco a Mercado Pago) se habilitan junto con las cuentas en la Fase 1.
        </p>
      )}

      <div className="mt-5">
        <Input label="Nota (opcional)" placeholder="Ej: compra semanal" />
      </div>

      <Button block size="lg" className="mt-6" disabled={!cents || cents <= 0} onClick={onClose}>
        Guardar
      </Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Vista previa · el guardado se activa en la Fase 1</p>
    </Sheet>
  )
}
