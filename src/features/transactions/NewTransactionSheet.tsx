import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { DatePicker } from '@/components/ui/DatePicker'
import { AutoTextarea } from '@/components/ui/AutoTextarea'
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
import { formatMoney, formatMoneyInputLive, parseMoneyInput } from '@/lib/money'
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
 * Mantiene altura consistente entre Gasto, Ingreso y Transferencia.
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
      const raw = (editing.amount_cents / 100).toFixed(editing.amount_cents % 100 === 0 ? 0 : 2).replace('.', ',')
      setAmount(formatMoneyInputLive(raw))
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

  const accountOptions = useMemo(
    () =>
      accounts.map((a) => ({
        value: a.id,
        label: a.name,
        sublabel: a.currency,
        dotColor: a.color,
      })),
    [accounts],
  )

  const toAccountOptions = useMemo(
    () => accountOptions.filter((a) => a.value !== accountId),
    [accountOptions, accountId],
  )

  const memberOptions = useMemo(
    () =>
      members.map((m) => ({
        value: m.user_id,
        label: m.profile.display_name,
        dotColor: m.profile.avatar_color,
      })),
    [members],
  )

  const splitOptions = useMemo(
    () => SPLIT_OPTIONS.map((mode) => ({ value: mode, label: SPLIT_MODE_LABELS[mode] })),
    [],
  )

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
      toast.info('Cuotas eliminadas')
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
      toast.info('Movimiento eliminado')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos eliminar el movimiento.')
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Editar movimiento' : 'Nuevo movimiento'}>
      <form onSubmit={handleSubmit} className="flex min-h-[500px] flex-col justify-between gap-4 md:min-h-[590px]">
        <div className="space-y-4">
          {/* Selector de pestañas */}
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
                  type === t.value ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Monto con separadores de miles en vivo */}
          <div className="py-2 text-center">
            <label htmlFor="tx-amount" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Monto ({currency})<span className="ml-0.5 text-expense" aria-hidden="true">*</span>
            </label>
            <div className="mt-1 flex items-center justify-center gap-1.5">
              <span className="text-3xl font-bold text-muted-foreground">{currency === 'USD' ? 'US$' : '$'}</span>
              <input
                id="tx-amount"
                inputMode="decimal"
                autoComplete="off"
                autoFocus={!editing}
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(formatMoneyInputLive(e.target.value))}
                className={cn(
                  'tabular w-full max-w-[280px] bg-transparent text-center text-4xl font-extrabold tracking-tight outline-none placeholder:text-border sm:text-5xl',
                  type === 'income' && 'text-income',
                )}
              />
            </div>
            <p className="mt-1 h-4 text-xs text-muted-foreground tabular">
              {cents !== null && cents > 0 ? formatMoney(cents, currency) : ''}
            </p>
          </div>

          {/* Zona central de altura uniforme para las 3 pestañas */}
          {type !== 'transfer' ? (
            <div>
              <p className="mb-2 text-sm font-semibold">
                Categoría<span className="ml-0.5 text-expense" aria-hidden="true">*</span>
              </p>
              <div
                className={cn(
                  'no-scrollbar h-44 overflow-y-auto rounded-2xl border border-border/60 bg-background/40 p-2',
                  type === 'income' ? 'grid grid-cols-3 content-center gap-2.5' : 'grid grid-cols-4 content-start gap-2',
                )}
              >
                {filteredCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 transition-all active:scale-95',
                      categoryId === c.id ? 'border-brand bg-brand-soft/60' : 'border-transparent hover:bg-surface/80',
                    )}
                  >
                    <CategoryIcon icon={c.icon} color={c.color} size={type === 'income' ? 'md' : 'sm'} />
                    <span className="line-clamp-2 text-center text-[11px] font-semibold leading-tight">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[204px] flex-col justify-center rounded-2xl border border-border/60 bg-background/40 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Mover dinero entre cuentas
              </p>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
                <Select className="min-w-0" label="Desde" required value={accountId} onChange={setAccountId} options={accountOptions} />
                <div className="grid size-8 h-11 place-items-center text-brand">
                  <ArrowRight className="size-4" />
                </div>
                <Select
                  className="min-w-0"
                  label="Hacia"
                  required
                  value={toAccountId}
                  onChange={setToAccountId}
                  options={toAccountOptions}
                  placeholder="Destino…"
                />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Las transferencias actualizan el saldo de ambas cuentas sin sumarse como gasto del mes.
              </p>
            </div>
          )}

          {/* Cuenta y Fecha (en Transferencia solo Fecha porque las cuentas ya están arriba) */}
          {type !== 'transfer' ? (
            <div className="grid grid-cols-2 gap-3">
              <Select label="Cuenta" required value={accountId} onChange={setAccountId} options={accountOptions} />
              <DatePicker label="Fecha" required value={occurredOn} onChange={setOccurredOn} openUp />
            </div>
          ) : (
            <DatePicker label="Fecha de transferencia" required value={occurredOn} onChange={setOccurredOn} openUp />
          )}

          {/* Quién pagó + División */}
          {members.length > 0 && type !== 'transfer' && (
            <div className={cn('grid gap-3', type === 'expense' ? 'grid-cols-2' : 'grid-cols-1')}>
              <Select
                label={type === 'income' ? 'Quién recibió' : 'Quién pagó'}
                required
                value={paidBy}
                onChange={setPaidBy}
                options={memberOptions}
              />
              {type === 'expense' && (
                <Select
                  label="División"
                  required
                  value={splitMode}
                  onChange={(v) => setSplitMode(v as SplitMode)}
                  options={splitOptions}
                />
              )}
            </div>
          )}

          {/* Cuotas (solo gasto con tarjeta de crédito) */}
          {isCreditCardExpense && (
            <div className="space-y-2 rounded-2xl border border-brand/30 bg-brand-soft/30 p-3">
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

          {/* Nota auto-expandible */}
          <AutoTextarea
            label="Nota (opcional)"
            placeholder="Ej: Coto, alquiler, cena… (Enter para nueva línea)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* Pie fijo abajo */}
        <div className="space-y-3 pt-1">
          {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

          <div className="flex gap-2">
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
            <Button
              type="submit"
              block
              size="lg"
              disabled={saveTx.isPending || saveBatch.isPending || !cents || cents <= 0}
            >
              {saveTx.isPending || saveBatch.isPending
                ? 'Guardando…'
                : editing
                  ? 'Guardar cambios'
                  : isCreditCardExpense && installments > 1
                    ? `Guardar en ${installments} cuotas`
                    : 'Guardar'}
            </Button>
          </div>
        </div>
      </form>
    </Sheet>
  )
}
