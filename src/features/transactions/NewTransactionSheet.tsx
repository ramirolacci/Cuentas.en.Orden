import { useEffect, useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CategoryIcon } from '@/components/CategoryIcon'
import {
  useAccounts,
  useCategories,
  useDeleteInstallmentGroup,
  useDeleteTransaction,
  useHousehold,
  useSaveTransaction,
  useSaveTransactionsBatch,
} from '@/hooks/useHouseholdData'
import { useAuth } from '@/lib/auth'
import { formatMoney, parseMoneyInput } from '@/lib/money'
import { todayIso } from '@/lib/finance'
import { buildInstallmentPlan } from '@/lib/phase2'
import { SPLIT_MODE_LABELS, type SplitMode, type Transaction, type TransactionType } from '@/lib/types'
import { toast } from '@/stores/toast'
import { cn } from '@/lib/utils'

const INSTALLMENT_PRESETS = [1, 3, 6, 9, 12, 18] as const

const TYPES: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
  { value: 'transfer', label: 'Transferencia' },
]

const SPLIT_OPTIONS: SplitMode[] = ['equal', 'proportional', 'personal']

interface Props {
  open: boolean
  editing: Transaction | null
  onClose: () => void
}

/**
 * Carga rápida y edición de movimientos (< 5 segundos).
 */
export function NewTransactionSheet({ open, editing, onClose }: Props) {
  const { user } = useAuth()
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)

  const saveTx = useSaveTransaction(household?.id)
  const saveBatch = useSaveTransactionsBatch(household?.id)
  const deleteTx = useDeleteTransaction(household?.id)
  const deleteGroup = useDeleteInstallmentGroup(household?.id)

  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [accountId, setAccountId] = useState<string>('')
  const [toAccountId, setToAccountId] = useState<string>('')
  const [occurredOn, setOccurredOn] = useState(todayIso())
  const [paidBy, setPaidBy] = useState<string>(user?.id ?? '')
  const [splitMode, setSplitMode] = useState<SplitMode>('equal')
  const [installments, setInstallments] = useState<number>(1)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setConfirmDelete(false)

    if (editing) {
      setType(editing.type)
      const whole = (editing.amount_cents / 100).toFixed(editing.amount_cents % 100 === 0 ? 0 : 2).replace('.', ',')
      setAmount(whole)
      setCategoryId(editing.category_id ?? '')
      setAccountId(editing.account_id)
      setToAccountId(editing.to_account_id ?? '')
      setOccurredOn(editing.occurred_on)
      setPaidBy(editing.paid_by)
      setSplitMode(editing.split_mode)
      setNote(editing.note ?? '')
    } else {
      setType('expense')
      setAmount('')
      setCategoryId('')
      setAccountId(accounts[0]?.id ?? '')
      setToAccountId(accounts[1]?.id ?? '')
      setOccurredOn(todayIso())
      setPaidBy(user?.id ?? members[0]?.user_id ?? '')
      setSplitMode(household?.default_split_mode ?? 'equal')
      setInstallments(1)
      setNote('')
    }
  }, [open, editing, accounts, members, household?.default_split_mode, user?.id])

  const selectedAccount = accounts.find((a) => a.id === accountId) ?? accounts[0]
  const isCreditCardExpense = !editing && type === 'expense' && selectedAccount?.type === 'credit_card'
  const currency = selectedAccount?.currency ?? household?.default_currency ?? 'ARS'
  const cents = parseMoneyInput(amount)
  const filteredCategories = categories.filter((c) => c.kind === (type === 'income' ? 'income' : 'expense'))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!cents || cents <= 0) {
      setError('Ingresá un monto mayor a cero.')
      return
    }
    if (!accountId) {
      setError('Elegí una cuenta.')
      return
    }
    if (type === 'transfer') {
      if (!toAccountId || toAccountId === accountId) {
        setError('Elegí una cuenta de destino distinta a la de origen.')
        return
      }
    } else if (!categoryId) {
      setError('Elegí una categoría.')
      return
    }

    try {
      if (isCreditCardExpense && installments > 1) {
        const groupId = crypto.randomUUID()
        const plan = buildInstallmentPlan(cents, installments, occurredOn)
        await saveBatch.mutateAsync(
          plan.map((p) => ({
            type: 'expense',
            amount_cents: p.amountCents,
            currency,
            occurred_on: p.occurredOn,
            account_id: accountId,
            category_id: categoryId,
            note,
            paid_by: paidBy || user!.id,
            split_mode: splitMode,
            installment_group_id: groupId,
            installment_number: p.number,
            installment_total: p.total,
          })),
        )
        toast.success(`Guardado en ${installments} cuotas`)
      } else {
        await saveTx.mutateAsync({
          id: editing?.id,
          type,
          amount_cents: cents,
          currency,
          occurred_on: occurredOn,
          account_id: accountId,
          to_account_id: type === 'transfer' ? toAccountId : null,
          category_id: type === 'transfer' ? null : categoryId,
          note,
          paid_by: paidBy || user!.id,
          split_mode: type === 'expense' ? splitMode : 'equal',
          recurring_rule_id: editing?.recurring_rule_id ?? null,
          recurring_period: editing?.recurring_period ?? null,
          installment_group_id: editing?.installment_group_id ?? null,
          installment_number: editing?.installment_number ?? null,
          installment_total: editing?.installment_total ?? null,
        })
        toast.success(editing ? 'Movimiento actualizado' : 'Movimiento guardado')
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el movimiento.')
    }
  }

  const handleDeleteGroup = async () => {
    if (!editing?.installment_group_id) return
    try {
      await deleteGroup.mutateAsync(editing.installment_group_id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos eliminar las cuotas.')
    }
  }

  const handleDelete = async () => {
    if (!editing) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    try {
      await deleteTx.mutateAsync(editing.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos eliminar el movimiento.')
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Editar movimiento' : 'Nuevo movimiento'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                setType(t.value)
                setCategoryId('')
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

        <div className="py-3 text-center">
          <label htmlFor="tx-amount" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Monto ({currency})
          </label>
          <div className="mt-1 flex items-center justify-center gap-1">
            <span className="text-3xl font-bold text-muted-foreground">{currency === 'USD' ? 'US$' : '$'}</span>
            <input
              id="tx-amount"
              inputMode="decimal"
              autoComplete="off"
              autoFocus={!editing}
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
            <p className="mt-1 text-xs text-muted-foreground tabular">{formatMoney(cents, currency)}</p>
          )}
        </div>

        {type !== 'transfer' && (
          <div>
            <p className="mb-2 text-sm font-semibold">Categoría</p>
            <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto pr-1">
              {filteredCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(c.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 transition-all active:scale-95',
                    categoryId === c.id ? 'border-brand bg-brand-soft/50' : 'border-transparent hover:bg-surface-muted',
                  )}
                >
                  <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                  <span className="line-clamp-2 text-center text-[11px] font-medium leading-tight">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="tx-account" className="text-sm font-semibold">
              {type === 'transfer' ? 'Desde cuenta' : 'Cuenta'}
            </label>
            <select
              id="tx-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency})
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' ? (
            <div className="space-y-1.5">
              <label htmlFor="tx-to-account" className="text-sm font-semibold">
                Hacia cuenta
              </label>
              <select
                id="tx-to-account"
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              >
                <option value="">Elegir…</option>
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="tx-date" className="text-sm font-semibold">
                Fecha
              </label>
              <input
                id="tx-date"
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              />
            </div>
          )}
        </div>

        {type === 'transfer' && (
          <div className="space-y-1.5">
            <label htmlFor="tx-date-tr" className="text-sm font-semibold">
              Fecha
            </label>
            <input
              id="tx-date-tr"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
            />
          </div>
        )}

        {members.length > 0 && type !== 'transfer' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="tx-paidby" className="text-sm font-semibold">
                {type === 'income' ? 'Quién recibió' : 'Quién pagó'}
              </label>
              <select
                id="tx-paidby"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile.display_name}
                  </option>
                ))}
              </select>
            </div>

            {type === 'expense' && (
              <div className="space-y-1.5">
                <label htmlFor="tx-split" className="text-sm font-semibold">
                  División
                </label>
                <select
                  id="tx-split"
                  value={splitMode}
                  onChange={(e) => setSplitMode(e.target.value as SplitMode)}
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
                >
                  {SPLIT_OPTIONS.map((mode) => (
                    <option key={mode} value={mode}>
                      {SPLIT_MODE_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {isCreditCardExpense && (
          <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Cuotas</p>
              {cents !== null && cents > 0 && installments > 1 && (
                <p className="tabular text-xs font-bold text-brand">
                  {installments} × {formatMoney(Math.round(cents / installments), currency, { compact: true })}
                </p>
              )}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {INSTALLMENT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setInstallments(n)}
                  className={cn(
                    'h-9 rounded-xl text-xs font-bold transition',
                    installments === n
                      ? 'bg-brand text-brand-foreground shadow-xs'
                      : 'bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  {n === 1 ? '1 pago' : `${n}c`}
                </button>
              ))}
            </div>
          </div>
        )}

        {editing?.installment_group_id && editing.installment_number && editing.installment_total && (
          <div className="flex items-center justify-between rounded-xl bg-brand-soft/40 px-3 py-2 text-xs">
            <span className="font-semibold text-brand">
              Cuota {editing.installment_number} de {editing.installment_total}
            </span>
            <button
              type="button"
              onClick={handleDeleteGroup}
              disabled={deleteGroup.isPending}
              className="font-semibold text-expense hover:underline"
            >
              Eliminar todas las cuotas
            </button>
          </div>
        )}

        <Input
          label="Nota (opcional)"
          placeholder="Ej: Coto, alquiler, cena…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

        <div className="flex gap-2 pt-1">
          {editing && (
            <Button
              type="button"
              variant={confirmDelete ? 'danger' : 'outline'}
              size="lg"
              onClick={handleDelete}
              disabled={deleteTx.isPending}
              className="shrink-0"
            >
              <Trash2 className="size-5" />
              {confirmDelete ? 'Confirmar' : ''}
            </Button>
          )}
          <Button type="submit" block size="lg" disabled={saveTx.isPending || saveBatch.isPending || !cents || cents <= 0}>
            {saveTx.isPending || saveBatch.isPending
              ? 'Guardando…'
              : editing
                ? 'Guardar cambios'
                : isCreditCardExpense && installments > 1
                  ? `Guardar en ${installments} cuotas`
                  : 'Guardar'}
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
