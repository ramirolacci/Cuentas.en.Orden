import { useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, CheckCircle2, Plus, Repeat, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MonthSwitcher } from '@/components/MonthSwitcher'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { AnimatedMoney } from '@/components/ui/AnimatedValue'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Amount } from '@/components/ui/Amount'
import {
  useAccounts,
  useArchiveRecurringRule,
  useCategories,
  useHousehold,
  useRecurringRules,
  useSaveRecurringRule,
  useSaveTransaction,
  useTransactions,
} from '@/hooks/useHouseholdData'
import { useAuth } from '@/lib/auth'
import { todayIso, toMonthKey } from '@/lib/finance'
import { getMonthlyRecurringStatus, type MonthlyRecurringItem } from '@/lib/phase2'
import { formatMoneyInputLive, parseMoneyInput } from '@/lib/money'
import { SPLIT_MODE_LABELS, type RecurringRule, type SplitMode } from '@/lib/types'
import { cn } from '@/lib/utils'

export function RecurringPage() {
  const [monthDate, setMonthDate] = useState(() => new Date())
  const monthKey = toMonthKey(monthDate)
  const today = todayIso()

  const { user } = useAuth()
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)
  const { data: rules = [] } = useRecurringRules(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)

  const saveRule = useSaveRecurringRule(household?.id)
  const archiveRule = useArchiveRecurringRule(household?.id)
  const saveTx = useSaveTransaction(household?.id)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringRule | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [amount, setAmount] = useState('')
  const [dayOfMonth, setDayOfMonth] = useState('10')
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [splitMode, setSplitMode] = useState<SplitMode>('equal')
  const [error, setError] = useState<string | null>(null)

  const summary = useMemo(
    () => getMonthlyRecurringStatus(rules, transactions, monthKey, today),
    [rules, transactions, monthKey, today],
  )
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const currency = household?.default_currency ?? 'ARS'

  const pendingItems = summary.items.filter((i) => i.status !== 'paid')
  const paidItems = summary.items.filter((i) => i.status === 'paid')

  const openCreate = () => {
    setEditing(null)
    setName('')
    setType('expense')
    setAmount('')
    setDayOfMonth('10')
    setAccountId(accounts[0]?.id ?? '')
    setCategoryId(categories.find((c) => c.kind === 'expense')?.id ?? '')
    setPaidBy(user?.id ?? members[0]?.user_id ?? '')
    setSplitMode(household?.default_split_mode ?? 'equal')
    setError(null)
    setSheetOpen(true)
  }

  const openEdit = (rule: RecurringRule) => {
    setEditing(rule)
    setName(rule.name)
    setType(rule.type)
    const raw = (rule.amount_cents / 100).toFixed(rule.amount_cents % 100 === 0 ? 0 : 2).replace('.', ',')
    setAmount(formatMoneyInputLive(raw))
    setDayOfMonth(String(rule.day_of_month))
    setAccountId(rule.account_id)
    setCategoryId(rule.category_id ?? '')
    setPaidBy(rule.paid_by)
    setSplitMode(rule.split_mode)
    setError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const cents = parseMoneyInput(amount)
    if (!name.trim()) return setError('Ingresá un nombre (ej: Alquiler, Internet).')
    if (!cents || cents <= 0) return setError('Ingresá un monto mayor a cero.')
    if (!accountId) return setError('Elegí una cuenta.')

    const acc = accounts.find((a) => a.id === accountId)
    const day = Math.min(31, Math.max(1, Number(dayOfMonth) || 1))

    try {
      await saveRule.mutateAsync({
        id: editing?.id,
        name,
        type,
        amount_cents: cents,
        currency: acc?.currency ?? currency,
        account_id: accountId,
        category_id: categoryId || null,
        day_of_month: day,
        paid_by: paidBy || user!.id,
        split_mode: type === 'expense' ? splitMode : 'equal',
      })
      setSheetOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el gasto fijo.')
    }
  }

  const handleMarkPaid = async (item: MonthlyRecurringItem) => {
    await saveTx.mutateAsync({
      type: item.rule.type,
      amount_cents: item.rule.amount_cents,
      currency: item.rule.currency,
      occurred_on: today,
      account_id: item.rule.account_id,
      category_id: item.rule.category_id,
      note: item.rule.name,
      paid_by: item.rule.paid_by,
      split_mode: item.rule.split_mode,
      recurring_rule_id: item.rule.id,
      recurring_period: monthKey,
    })
  }

  const filteredCats = categories.filter((c) => c.kind === type)
  const categoryOptions = useMemo(
    () => filteredCats.map((c) => ({ value: c.id, label: c.name, dotColor: c.color })),
    [filteredCats],
  )
  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: a.id, label: a.name, sublabel: a.currency, dotColor: a.color })),
    [accounts],
  )
  const memberOptions = useMemo(
    () => members.map((m) => ({ value: m.user_id, label: m.profile.display_name, dotColor: m.profile.avatar_color })),
    [members],
  )
  const splitOptions = useMemo(
    () => (['equal', 'proportional', 'personal'] as const).map((m) => ({ value: m, label: SPLIT_MODE_LABELS[m] })),
    [],
  )

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Gastos fijos"
        subtitle="Alquiler, servicios, suscripciones y sueldos"
        action={
          <div className="flex w-full items-center justify-between gap-2 md:w-auto">
            <MonthSwitcher date={monthDate} onChange={setMonthDate} />
            <Button size="sm" onClick={openCreate} className="shrink-0 gap-1.5 px-2.5 text-xs md:hidden">
              <Plus className="size-3.5" /> Nuevo gasto fijo
            </Button>
          </div>
        }
      />

      {/* Resumen del mes */}
      {summary.items.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          <Card className="p-3">
            <p className="text-[11px] font-semibold text-muted-foreground">Total fijos</p>
            <p className="mt-1 text-base font-extrabold">
              <AnimatedMoney cents={summary.plannedExpenseCents} currency={currency} />
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] font-semibold text-muted-foreground">Pagados</p>
            <p className="mt-1 text-base font-extrabold text-income">
              <AnimatedMoney cents={summary.paidExpenseCents} currency={currency} />
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] font-semibold text-muted-foreground">Pendientes</p>
            <p className="mt-1 text-base font-extrabold text-warning">
              <AnimatedMoney cents={summary.pendingExpenseCents} currency={currency} />
            </p>
          </Card>
        </div>
      )}

      <div className="hidden justify-end md:flex">
        <Button size="sm" onClick={openCreate}>
          <Plus className="size-4" /> Nuevo gasto fijo
        </Button>
      </div>

      {summary.items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Todavía no cargaste gastos fijos"
          description="Agregá alquiler, expensas, luz, internet o suscripciones para marcarlos pagados con un toque cada mes."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Crear primer gasto fijo
            </Button>
          }
        />
      ) : (
        <>
          {pendingItems.length > 0 && (
            <Card>
              <CardHeader title={`Pendientes (${pendingItems.length})`} />
              <ul className="divide-y divide-border">
                {pendingItems.map((item) => {
                  const cat = item.rule.category_id ? catMap.get(item.rule.category_id) : undefined
                  const dueText =
                    item.daysUntilDue < 0
                      ? `Vencido hace ${Math.abs(item.daysUntilDue)} d`
                      : item.daysUntilDue === 0
                        ? 'Vence hoy'
                        : item.daysUntilDue === 1
                          ? 'Vence mañana'
                          : `Día ${item.rule.day_of_month} (en ${item.daysUntilDue} d)`
                  return (
                    <li key={item.rule.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <button type="button" onClick={() => openEdit(item.rule)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <CategoryIcon icon={cat?.icon ?? 'receipt'} color={cat?.color ?? '#0f766e'} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{item.rule.name}</p>
                          <p
                            className={cn(
                              'flex items-center gap-1 text-xs font-medium',
                              item.status === 'overdue'
                                ? 'text-expense'
                                : item.status === 'due_soon'
                                  ? 'text-warning'
                                  : 'text-muted-foreground',
                            )}
                          >
                            <CalendarClock className="size-3.5" /> {dueText}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2">
                        <Amount
                          cents={item.rule.amount_cents}
                          currency={item.rule.currency}
                          tone={item.rule.type === 'income' ? 'income' : 'neutral'}
                        />
                        <Button size="sm" onClick={() => handleMarkPaid(item)} disabled={saveTx.isPending}>
                          {item.rule.type === 'income' ? 'Cobrar' : 'Pagar'}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}

          {paidItems.length > 0 && (
            <Card>
              <CardHeader title={`Pagados este mes (${paidItems.length})`} />
              <ul className="divide-y divide-border">
                {paidItems.map((item) => {
                  const cat = item.rule.category_id ? catMap.get(item.rule.category_id) : undefined
                  return (
                    <li key={item.rule.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 opacity-80">
                      <button type="button" onClick={() => openEdit(item.rule)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <CategoryIcon icon={cat?.icon ?? 'receipt'} color={cat?.color ?? '#059669'} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold line-through decoration-muted-foreground/50">
                            {item.rule.name}
                          </p>
                          <p className="flex items-center gap-1 text-xs font-medium text-income">
                            <CheckCircle2 className="size-3.5" /> Pagado el {item.paidTransaction?.occurred_on}
                          </p>
                        </div>
                      </button>
                      <Amount cents={item.paidTransaction?.amount_cents ?? item.rule.amount_cents} currency={item.rule.currency} />
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}
        </>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}
        panelClassName="md:overflow-visible"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t)
                  setCategoryId(categories.find((c) => c.kind === t)?.id ?? '')
                }}
                className={cn(
                  'h-9 rounded-lg text-sm font-semibold transition-all',
                  type === t ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
                )}
              >
                {t === 'expense' ? 'Gasto fijo' : 'Ingreso fijo'}
              </button>
            ))}
          </div>

          <Input
            label="Nombre"
            placeholder={type === 'expense' ? 'Ej: Alquiler, Internet, Prepaga' : 'Ej: Sueldo, Alquiler cobrado'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monto estimado"
              inputMode="decimal"
              placeholder="Ej: 450.000"
              value={amount}
              onChange={(e) => setAmount(formatMoneyInputLive(e.target.value))}
              required
            />
            <Input
              label={type === 'expense' ? 'Día de vencimiento' : 'Día de cobro'}
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              placeholder="1 a 31"
              value={dayOfMonth}
              onChange={(e) => setDayOfMonth(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select label="Categoría" required value={categoryId} onChange={setCategoryId} options={categoryOptions} />
            <Select label="Cuenta" required value={accountId} onChange={setAccountId} options={accountOptions} />
          </div>

          {members.length > 0 && (
            <div className={cn('grid gap-3', type === 'expense' ? 'grid-cols-2' : 'grid-cols-1')}>
              <Select
                label={type === 'expense' ? 'Quién paga' : 'Quién recibe'}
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

          {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

          <div className="flex gap-2 pt-1">
            {editing && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                aria-label="Eliminar gasto fijo"
                onClick={async () => {
                  await archiveRule.mutateAsync(editing.id)
                  setSheetOpen(false)
                }}
              >
                <Trash2 className="size-5" />
              </Button>
            )}
            <Button type="submit" block size="lg" disabled={saveRule.isPending}>
              {saveRule.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
