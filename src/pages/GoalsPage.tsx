import { useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, CheckCircle2, Pencil, PiggyBank, Plus, RefreshCw, Target, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { DatePicker } from '@/components/ui/DatePicker'
import { Sheet } from '@/components/ui/Sheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { Progress } from '@/components/ui/Progress'
import { AnimatedMoney, AnimatedNumber } from '@/components/ui/AnimatedValue'
import { CategoryIcon } from '@/components/CategoryIcon'
import { toast } from '@/stores/toast'
import {
  useAccounts,
  useArchiveSavingsGoal,
  useHousehold,
  useSaveSavingsGoal,
  useSavingsGoals,
  useTransactions,
} from '@/hooks/useHouseholdData'
import { todayIso } from '@/lib/finance'
import { calculateGoalProgress, calculateNetWorth } from '@/lib/phase4'
import { useExchangeRates, useRatesPrefStore, type DollarType } from '@/lib/rates'
import { CURRENCIES, formatMoney, formatMoneyInputLive, parseMoneyInput, type Currency } from '@/lib/money'
import type { SavingsGoal } from '@/lib/types'
import { cn } from '@/lib/utils'

const GOAL_ICONS = ['piggy', 'plane', 'home', 'car', 'health', 'education', 'gift', 'sparkles']
const GOAL_COLORS = ['#0f766e', '#0891b2', '#16a34a', '#2563eb', '#7c3aed', '#ea580c', '#db2777']
const DOLLAR_TYPES: DollarType[] = ['mep', 'blue', 'oficial']

export function GoalsPage() {
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)
  const { data: goals = [] } = useSavingsGoals(household?.id)

  const saveGoal = useSaveSavingsGoal(household?.id)
  const archiveGoal = useArchiveSavingsGoal(household?.id)

  const { data: rates, isFetching: refreshingRates, refetch: refetchRates } = useExchangeRates()
  const { preferredType, setPreferredType } = useRatesPrefStore()

  const activeQuote = rates?.quotes[preferredType]
  const arsPerUsd = activeQuote?.sell ?? 1200
  const today = todayIso()

  const netWorth = useMemo(
    () => calculateNetWorth(accounts, transactions, arsPerUsd),
    [accounts, transactions, arsPerUsd],
  )

  const goalCards = useMemo(
    () => goals.map((g) => calculateGoalProgress(g, today)),
    [goals, today],
  )

  const currencyOptions = useMemo(
    () => CURRENCIES.map((c) => ({ value: c, label: c === 'USD' ? 'USD — Dólares' : 'ARS — Pesos' })),
    [],
  )

  // Sheet crear/editar meta
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('0')
  const [targetDate, setTargetDate] = useState('')
  const [icon, setIcon] = useState('piggy')
  const [color, setColor] = useState(GOAL_COLORS[0]!)
  const [error, setError] = useState<string | null>(null)

  // Sheet aporte rápido
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null)
  const [contribAmount, setContribAmount] = useState('')

  const openCreate = () => {
    setEditing(null)
    setName('')
    setCurrency('USD')
    setTargetAmount('')
    setCurrentAmount('0')
    setTargetDate('')
    setIcon('piggy')
    setColor(GOAL_COLORS[0]!)
    setError(null)
    setSheetOpen(true)
  }

  const openEdit = (g: SavingsGoal) => {
    setEditing(g)
    setName(g.name)
    setCurrency(g.currency)
    const rawTarget = (g.target_cents / 100).toFixed(g.target_cents % 100 === 0 ? 0 : 2).replace('.', ',')
    const rawCurrent = (g.current_cents / 100).toFixed(g.current_cents % 100 === 0 ? 0 : 2).replace('.', ',')
    setTargetAmount(formatMoneyInputLive(rawTarget))
    setCurrentAmount(formatMoneyInputLive(rawCurrent))
    setTargetDate(g.target_date ?? '')
    setIcon(g.icon)
    setColor(g.color)
    setError(null)
    setSheetOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const targetCents = parseMoneyInput(targetAmount)
    const currentCents = parseMoneyInput(currentAmount || '0')
    if (!name.trim()) return setError('Ingresá un nombre para la meta.')
    if (!targetCents || targetCents <= 0) return setError('El objetivo debe ser mayor a cero.')
    if (currentCents === null || currentCents < 0) return setError('El monto ahorrado es inválido.')

    await saveGoal.mutateAsync({
      id: editing?.id,
      name,
      currency,
      target_cents: targetCents,
      current_cents: currentCents,
      target_date: targetDate || null,
      icon,
      color,
    })
    setSheetOpen(false)
  }

  const handleContribute = async (e: FormEvent) => {
    e.preventDefault()
    if (!contribGoal) return
    const delta = parseMoneyInput(contribAmount)
    if (!delta) return
    await saveGoal.mutateAsync({
      id: contribGoal.id,
      name: contribGoal.name,
      currency: contribGoal.currency,
      target_cents: contribGoal.target_cents,
      current_cents: Math.max(0, contribGoal.current_cents + delta),
      target_date: contribGoal.target_date,
      icon: contribGoal.icon,
      color: contribGoal.color,
    })
    setContribGoal(null)
    setContribAmount('')
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Ahorro y dólares"
        subtitle="Patrimonio ARS/USD, cotizaciones y metas"
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" /> Nueva meta
          </Button>
        }
      />

      {/* Patrimonio + Cotizaciones lado a lado en escritorio */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          data-anim="hero"
          className="relative min-w-0 overflow-hidden rounded-3xl bg-brand p-5 text-brand-foreground shadow-float lg:col-span-6"
        >
          <div className="absolute -right-10 -top-10 size-44 rounded-full bg-accent/25" />
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
            Patrimonio total · Dólar {activeQuote?.label ?? 'MEP'} (${arsPerUsd.toLocaleString('es-AR')})
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">
            <AnimatedMoney cents={netWorth.totalInArsCents} currency="ARS" />
          </p>
          <p className="text-sm font-semibold opacity-90">
            ≈ <AnimatedMoney cents={netWorth.totalInUsdCents} currency="USD" />
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <p className="text-xs opacity-85">En pesos (ARS)</p>
              <p className="mt-0.5 text-base font-bold">
                <AnimatedMoney cents={netWorth.arsCents} currency="ARS" />
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <p className="text-xs opacity-85">En dólares (USD)</p>
              <p className="mt-0.5 text-base font-bold">
                <AnimatedMoney cents={netWorth.usdCents} currency="USD" />
              </p>
            </div>
          </div>
        </div>

        {/* Cotizaciones del dólar */}
        <Card className="flex min-w-0 flex-col justify-between lg:col-span-6">
          <CardHeader
            title="Cotizaciones (elegí tu referencia)"
            action={
              <button
                type="button"
                onClick={async () => {
                  await refetchRates()
                  toast.success('Cotizaciones actualizadas')
                }}
                disabled={refreshingRates}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand"
              >
                <RefreshCw className={cn('size-3.5', refreshingRates && 'animate-spin')} /> Actualizar
              </button>
            }
          />
          <div className="grid grid-cols-3 gap-2">
            {DOLLAR_TYPES.map((t) => {
              const q = rates?.quotes[t]
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPreferredType(t)}
                  className={cn(
                    'rounded-2xl border-2 p-2.5 text-left transition xl:p-3',
                    preferredType === t
                      ? 'border-brand bg-brand-soft/40'
                      : 'border-border bg-background/60 hover:border-brand/40',
                  )}
                >
                  <p className="text-xs font-bold text-muted-foreground">{q?.label ?? t.toUpperCase()}</p>
                  <p className="mt-1 text-base font-extrabold xl:text-lg">
                    {q ? <AnimatedNumber value={Math.round(q.sell)} prefix="$" locale /> : '—'}
                  </p>
                  <p className="tabular text-[11px] text-muted-foreground">
                    Compra ${q ? Math.round(q.buy).toLocaleString('es-AR') : '—'}
                  </p>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Metas de ahorro */}
      {goalCards.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Creá tu primera meta de ahorro"
          description="Vacaciones, fondo de emergencia, auto o mudanza — seguí el avance en pesos o dólares con aporte mensual sugerido."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Nueva meta
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {goalCards.map(({ goal, percentage, remainingCents, isCompleted, monthsLeft, suggestedMonthlyCents }) => {
            const isExpired = Boolean(!isCompleted && goal.target_date && goal.target_date < today)
            return (
              <Card key={goal.id} className="min-w-0 overflow-hidden">
                <div className="flex items-start gap-2 sm:gap-3">
                  <button type="button" onClick={() => openEdit(goal)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left sm:gap-3">
                    <CategoryIcon icon={goal.icon} color={goal.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold sm:text-base">{goal.name}</p>
                        {isCompleted && <CheckCircle2 className="size-4 shrink-0 text-income" />}
                      </div>
                      <p className="tabular truncate text-xs text-muted-foreground">
                        {formatMoney(goal.current_cents, goal.currency, { compact: true })} de{' '}
                        {formatMoney(goal.target_cents, goal.currency, { compact: true })}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Editar ${goal.name}`}
                      onClick={() => openEdit(goal)}
                      className="size-8 p-0 sm:h-9 sm:w-auto sm:px-2.5"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setContribGoal(goal)
                        setContribAmount('')
                      }}
                      className="h-8 px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-sm"
                    >
                      <PiggyBank className="size-3.5 sm:size-4" /> Aportar
                    </Button>
                  </div>
                </div>

                <Progress
                  value={percentage}
                  max={100}
                  barColor={isCompleted ? 'var(--income)' : goal.color}
                  label={goal.name}
                  className="mt-3 h-2.5"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                  <span className="font-bold">
                    <AnimatedNumber value={percentage} suffix="% completado" />
                  </span>
                  {isCompleted ? (
                    <span className="font-semibold text-income">¡Meta alcanzada! 🎉</span>
                  ) : isExpired ? (
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      className="inline-flex items-center gap-1 font-semibold text-warning hover:underline"
                    >
                      <CalendarClock className="size-3.5" /> Fecha vencida · Posponer meta
                    </button>
                  ) : suggestedMonthlyCents && monthsLeft ? (
                    <span className="tabular text-muted-foreground">
                      Sugerido: <strong>{formatMoney(suggestedMonthlyCents, goal.currency, { compact: true })}/mes</strong> ({monthsLeft} m)
                    </span>
                  ) : (
                    <span className="tabular text-muted-foreground">
                      Faltan {formatMoney(remainingCents, goal.currency, { compact: true })}
                    </span>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Sheet crear/editar meta */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Editar meta' : 'Nueva meta de ahorro'}
        panelClassName="md:overflow-visible"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nombre" placeholder="Ej: Vacaciones, Fondo de emergencia" value={name} onChange={(e) => setName(e.target.value)} required />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Moneda"
              required
              value={currency}
              onChange={(v) => setCurrency(v as Currency)}
              options={currencyOptions}
            />
            <Input
              label="Objetivo"
              inputMode="decimal"
              placeholder="Ej: 2.000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(formatMoneyInputLive(e.target.value))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Ya ahorrado"
              inputMode="decimal"
              placeholder="Ej: 500"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(formatMoneyInputLive(e.target.value))}
            />
            <DatePicker
              label="Fecha objetivo (opcional)"
              value={targetDate}
              onChange={setTargetDate}
              placeholder="Sin fecha"
              clearable
              openUp
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Color</p>
            <div className="flex flex-wrap gap-2">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn('size-8 rounded-full transition', color === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-surface')}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Ícono</p>
            <div className="grid grid-cols-8 gap-1.5">
              {GOAL_ICONS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIcon(k)}
                  className={cn(
                    'grid place-items-center rounded-xl border-2 p-1 transition',
                    icon === k ? 'border-brand bg-brand-soft/40' : 'border-transparent hover:bg-surface-muted',
                  )}
                >
                  <CategoryIcon icon={k} color={color} size="sm" />
                </button>
              ))}
            </div>
          </div>

          {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

          <div className="flex gap-2 pt-1">
            {editing && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                aria-label="Eliminar meta"
                onClick={async () => {
                  await archiveGoal.mutateAsync(editing.id)
                  setSheetOpen(false)
                }}
              >
                <Trash2 className="size-5" />
              </Button>
            )}
            <Button type="submit" block size="lg" disabled={saveGoal.isPending}>
              {saveGoal.isPending ? 'Guardando…' : 'Guardar meta'}
            </Button>
          </div>
        </form>
      </Sheet>

      {/* Sheet aporte rápido */}
      <Sheet
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Aportar a ${contribGoal?.name ?? ''}`}
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <Input
            label={`Monto a sumar (${contribGoal?.currency ?? 'USD'})`}
            inputMode="decimal"
            hint="Podés usar un monto negativo (ej: -1.000) para restar."
            placeholder="Ej: 1.500"
            value={contribAmount}
            onChange={(e) => setContribAmount(formatMoneyInputLive(e.target.value, { allowNegative: true }))}
            autoFocus
            required
          />
          <Button type="submit" block size="lg" disabled={saveGoal.isPending}>
            {saveGoal.isPending ? 'Actualizando…' : 'Confirmar aporte'}
          </Button>
        </form>
      </Sheet>
    </div>
  )
}
