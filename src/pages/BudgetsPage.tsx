import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Handshake,
  PieChart,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MonthSwitcher } from '@/components/MonthSwitcher'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Progress } from '@/components/ui/Progress'
import { AnimatedMoney, AnimatedNumber } from '@/components/ui/AnimatedValue'
import { Sheet } from '@/components/ui/Sheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { CategoryIcon } from '@/components/CategoryIcon'
import { UserAvatar } from '@/components/UserAvatar'
import {
  useBudgets,
  useCategories,
  useCreateSettlement,
  useDeleteBudget,
  useDeleteSettlement,
  useHousehold,
  useSaveBudget,
  useSettlements,
  useTransactions,
} from '@/hooks/useHouseholdData'
import { todayIso, toMonthKey } from '@/lib/finance'
import { calculateBudgetReport, calculateCoupleBalance, type DebtTransfer } from '@/lib/phase3'
import { formatMoney, formatMoneyInputLive, parseMoneyInput } from '@/lib/money'
import type { Budget } from '@/lib/types'
import { toast } from '@/stores/toast'
import { cn } from '@/lib/utils'

export function BudgetsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'pareja' ? 'pareja' : 'presupuestos'

  const [monthDate, setMonthDate] = useState(() => new Date())
  const monthKey = toMonthKey(monthDate)
  const today = todayIso()

  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: categories = [] } = useCategories(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)
  const { data: budgets = [] } = useBudgets(household?.id)
  const { data: settlements = [] } = useSettlements(household?.id)

  const saveBudget = useSaveBudget(household?.id)
  const deleteBudget = useDeleteBudget(household?.id)
  const createSettlement = useCreateSettlement(household?.id)
  const deleteSettlement = useDeleteSettlement(household?.id)

  const currency = household?.default_currency ?? 'ARS'
  const expenseCategories = useMemo(() => categories.filter((c) => c.kind === 'expense'), [categories])
  const expenseCategoryOptions = useMemo(
    () => expenseCategories.map((c) => ({ value: c.id, label: c.name, dotColor: c.color })),
    [expenseCategories],
  )
  const memberMap = useMemo(() => new Map(members.map((m) => [m.user_id, m])), [members])

  const budgetReport = useMemo(
    () => calculateBudgetReport(budgets, transactions, categories, monthKey, currency),
    [budgets, transactions, categories, monthKey, currency],
  )

  const coupleReport = useMemo(
    () => calculateCoupleBalance(members, transactions, settlements, monthKey, currency),
    [members, transactions, settlements, monthKey, currency],
  )

  const monthSettlements = useMemo(
    () => settlements.filter((s) => s.period === monthKey && s.currency === currency),
    [settlements, monthKey, currency],
  )

  const usesProportional = useMemo(
    () =>
      household?.default_split_mode === 'proportional' ||
      transactions.some(
        (tx) =>
          tx.type === 'expense' &&
          tx.occurred_on.startsWith(monthKey) &&
          tx.currency === currency &&
          tx.split_mode === 'proportional',
      ),
    [household?.default_split_mode, transactions, monthKey, currency],
  )

  // Sheet para crear/editar presupuesto
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [categoryId, setCategoryId] = useState('')
  const [limitAmount, setLimitAmount] = useState('')
  const [error, setError] = useState<string | null>(null)

  const setTab = (tab: 'presupuestos' | 'pareja') => {
    setSearchParams(tab === 'pareja' ? { tab: 'pareja' } : {}, { replace: true })
  }

  const openCreateBudget = () => {
    const budgetedIds = new Set(budgets.map((b) => b.category_id))
    const firstAvailable = expenseCategories.find((c) => !budgetedIds.has(c.id)) ?? expenseCategories[0]
    setEditingBudget(null)
    setCategoryId(firstAvailable?.id ?? '')
    setLimitAmount('')
    setError(null)
    setSheetOpen(true)
  }

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b)
    setCategoryId(b.category_id)
    const raw = (b.amount_cents / 100).toFixed(b.amount_cents % 100 === 0 ? 0 : 2).replace('.', ',')
    setLimitAmount(formatMoneyInputLive(raw))
    setError(null)
    setSheetOpen(true)
  }

  const handleSaveBudget = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const cents = parseMoneyInput(limitAmount)
    if (!categoryId) return setError('Elegí una categoría.')
    if (!cents || cents <= 0) return setError('Ingresá un límite mayor a cero.')
    try {
      await saveBudget.mutateAsync({ id: editingBudget?.id, category_id: categoryId, amount_cents: cents, currency })
      setSheetOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el presupuesto.')
    }
  }

  const handleSettle = async (transfer: DebtTransfer) => {
    await createSettlement.mutateAsync({
      from_user_id: transfer.fromUserId,
      to_user_id: transfer.toUserId,
      amount_cents: transfer.amountCents,
      currency,
      period: monthKey,
      settled_on: today,
      note: 'Saldado del mes',
    })
    toast.success('¡Cuentas saldadas! 🎉')
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Presupuestos"
        subtitle="Límites del mes y cuentas en pareja"
        action={<MonthSwitcher date={monthDate} onChange={setMonthDate} />}
      />

      {/* Pestañas */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
        <button
          type="button"
          onClick={() => setTab('presupuestos')}
          className={cn(
            'flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all',
            activeTab === 'presupuestos' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
          )}
        >
          <PieChart className="size-4" /> Presupuestos
        </button>
        <button
          type="button"
          onClick={() => setTab('pareja')}
          className={cn(
            'flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all',
            activeTab === 'pareja' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
          )}
        >
          <Users className="size-4" /> En pareja
          {coupleReport.transfers.length > 0 && (
            <span className="size-2 rounded-full bg-warning" aria-label="Hay saldo pendiente" />
          )}
        </button>
      </div>

      {activeTab === 'presupuestos' ? (
        <>
          {/* Resumen global + Regla 50/30/20 lado a lado en escritorio */}
          {(budgetReport.items.length > 0 || budgetReport.rule503020.baseCents > 0) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {budgetReport.items.length > 0 && (
                <Card className="flex flex-col justify-between">
                  <div>
                    <div className="mb-2 flex items-baseline justify-between">
                      <p className="text-sm font-bold">Total presupuestado</p>
                      <p className="text-sm font-bold text-muted-foreground">
                        <AnimatedNumber value={budgetReport.totalPercentage} suffix="% usado" />
                      </p>
                    </div>
                    <Progress value={budgetReport.totalSpentCents} max={budgetReport.totalLimitCents} label="Presupuesto global" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="tabular text-muted-foreground">
                      {formatMoney(budgetReport.totalSpentCents, currency, { compact: true })} de{' '}
                      {formatMoney(budgetReport.totalLimitCents, currency, { compact: true })}
                    </span>
                    <div className="flex gap-2">
                      {budgetReport.warningCount > 0 && (
                        <span className="rounded-full bg-warning/15 px-2.5 py-0.5 font-semibold text-warning">
                          {budgetReport.warningCount} cerca del límite
                        </span>
                      )}
                      {budgetReport.exceededCount > 0 && (
                        <span className="rounded-full bg-expense/15 px-2.5 py-0.5 font-semibold text-expense">
                          {budgetReport.exceededCount} excedidos
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              )}

              {budgetReport.rule503020.baseCents > 0 && (
                <Card>
                  <CardHeader title="Regla 50 / 30 / 20" />
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <RuleBox
                      label="Necesidades"
                      target="Meta 50%"
                      pct={budgetReport.rule503020.needsPct}
                      cents={budgetReport.rule503020.needsCents}
                      currency={currency}
                      tone={budgetReport.rule503020.needsPct > 55 ? 'text-warning' : 'text-brand'}
                    />
                    <RuleBox
                      label="Deseos"
                      target="Meta 30%"
                      pct={budgetReport.rule503020.wantsPct}
                      cents={budgetReport.rule503020.wantsCents}
                      currency={currency}
                      tone={budgetReport.rule503020.wantsPct > 35 ? 'text-expense' : 'text-info'}
                    />
                    <RuleBox
                      label="Ahorro"
                      target="Meta 20%"
                      pct={budgetReport.rule503020.savingsPct}
                      cents={budgetReport.rule503020.savingsCents}
                      currency={currency}
                      tone={budgetReport.rule503020.savingsPct >= 20 ? 'text-income' : 'text-muted-foreground'}
                    />
                  </div>
                </Card>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button size="sm" onClick={openCreateBudget}>
              <Plus className="size-4" /> Definir límite
            </Button>
          </div>

          {budgetReport.items.length === 0 ? (
            <EmptyState
              icon={PieChart}
              title="Sin presupuestos definidos"
              description="Poné límites mensuales a tus categorías clave (Supermercado, Salidas, Ropa…) y te avisamos al llegar al 80%."
              action={
                <Button onClick={openCreateBudget}>
                  <Plus className="size-4" /> Crear primer límite
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {budgetReport.items.map((item) => (
                <button
                  key={item.budget.id}
                  type="button"
                  onClick={() => openEditBudget(item.budget)}
                  className="rounded-2xl border border-border bg-surface p-4 text-left shadow-card transition hover:border-brand/50"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <CategoryIcon icon={item.category.icon} color={item.category.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{item.category.name}</p>
                      <p className="tabular text-xs text-muted-foreground">
                        {formatMoney(item.spentCents, currency, { compact: true })} de{' '}
                        {formatMoney(item.limitCents, currency, { compact: true })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'tabular text-sm font-bold',
                        item.level === 'exceeded'
                          ? 'text-expense'
                          : item.level === 'warning'
                            ? 'text-warning'
                            : 'text-muted-foreground',
                      )}
                    >
                      <AnimatedNumber value={item.percentage} suffix="%" />
                    </span>
                  </div>
                  <Progress value={item.spentCents} max={item.limitCents} label={item.category.name} />
                  {item.level === 'exceeded' ? (
                    <p className="mt-2 flex items-center gap-1 text-xs font-medium text-expense">
                      <AlertTriangle className="size-3.5" /> Excedido por{' '}
                      {formatMoney(-item.remainingCents, currency, { compact: true })}
                    </p>
                  ) : (
                    <p className="tabular mt-2 text-xs text-muted-foreground">
                      Quedan {formatMoney(item.remainingCents, currency, { compact: true })}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        /* TAB: DIVISIÓN EN PAREJA */
        <div className="space-y-4">
          {members.length < 2 ? (
            <EmptyState
              icon={Users}
              title="Invitá a tu pareja para dividir gastos"
              description="Cuando sean 2 integrantes en el hogar, acá vas a ver automáticamente cuánto pagó cada uno y quién le debe a quién."
              action={
                <Link to="/hogar">
                  <Button>Ir a Hogar y pareja</Button>
                </Link>
              }
            />
          ) : (
            <>
              {/* Veredicto principal */}
              {coupleReport.transfers.length === 0 ? (
                <Card className="flex items-center gap-4 border-income/30 bg-income/10">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-income/20 text-income">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold">¡Están a mano este mes!</p>
                    <p className="text-xs text-muted-foreground">
                      No hay saldos pendientes entre ustedes para este período.
                    </p>
                  </div>
                </Card>
              ) : (
                <div className="space-y-3">
                  {coupleReport.transfers.map((tr) => {
                    const from = memberMap.get(tr.fromUserId)
                    const to = memberMap.get(tr.toUserId)
                    return (
                      <Card key={`${tr.fromUserId}-${tr.toUserId}`} className="border-brand/30 bg-brand-soft/30">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-bold">
                              <span>{from?.profile.display_name ?? 'Integrante'}</span>
                              <ArrowRight className="size-4 text-brand" />
                              <span>{to?.profile.display_name ?? 'Integrante'}</span>
                            </p>
                            <p className="mt-1 text-2xl font-extrabold text-brand">
                              <AnimatedMoney cents={tr.amountCents} currency={currency} />
                            </p>
                            <p className="text-xs text-muted-foreground">Diferencia acumulada del mes</p>
                          </div>
                          <Button onClick={() => handleSettle(tr)} disabled={createSettlement.isPending}>
                            <Handshake className="size-4" />
                            {createSettlement.isPending ? 'Saldando…' : 'Saldar'}
                          </Button>
                        </div>
                      </Card>
                    )
                  })}
                </div>
              )}

              {/* Detalle por integrante */}
              <Card>
                <CardHeader
                  title="Aporte de cada uno"
                  action={
                    <Link to="/hogar" className="text-xs font-semibold text-brand hover:underline">
                      {usesProportional ? 'Configurar ingresos' : 'Configurar división'}
                    </Link>
                  }
                />
                <div className="space-y-3">
                  {coupleReport.members.map((mb) => (
                    <div key={mb.member.user_id} className="rounded-2xl border border-border bg-background/60 p-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={mb.member.profile.display_name}
                          color={mb.member.profile.avatar_color}
                          avatarUrl={mb.member.profile.avatar_url}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{mb.member.profile.display_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {usesProportional ? (
                              <>
                                Proporción ingresos: <strong>{mb.incomeSharePct}%</strong>
                              </>
                            ) : household?.default_split_mode === 'personal' ? (
                              <>
                                División por defecto: <strong>Personal</strong>
                              </>
                            ) : (
                              <>
                                División compartida: <strong>50/50</strong>
                              </>
                            )}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'tabular text-sm font-extrabold',
                            mb.netCents > 0 ? 'text-income' : mb.netCents < 0 ? 'text-expense' : 'text-muted-foreground',
                          )}
                        >
                          {mb.netCents === 0
                            ? 'A mano'
                            : formatMoney(mb.netCents, currency, { compact: true, signed: true })}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
                        <div>
                          <span className="text-muted-foreground">Pagó: </span>
                          <strong className="tabular">{formatMoney(mb.paidCents, currency, { compact: true })}</strong>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Le correspondía: </span>
                          <strong className="tabular">{formatMoney(mb.shareCents, currency, { compact: true })}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Gastos compartidos: <strong className="tabular">{formatMoney(coupleReport.sharedExpenseTotalCents, currency, { compact: true })}</strong> ·
                  Personales: <strong className="tabular">{formatMoney(coupleReport.personalExpenseTotalCents, currency, { compact: true })}</strong>
                </p>
              </Card>

              {/* Compensaciones registradas */}
              {monthSettlements.length > 0 && (
                <Card>
                  <CardHeader title="Compensaciones del mes" />
                  <ul className="divide-y divide-border">
                    {monthSettlements.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {memberMap.get(s.from_user_id)?.profile.display_name ?? 'Integrante'} →{' '}
                            {memberMap.get(s.to_user_id)?.profile.display_name ?? 'Integrante'}
                          </p>
                          <p className="text-xs text-muted-foreground">Saldado el {s.settled_on}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="tabular font-bold text-income">
                            {formatMoney(s.amount_cents, s.currency, { compact: true })}
                          </span>
                          <button
                            type="button"
                            aria-label="Eliminar compensación"
                            onClick={() => deleteSettlement.mutate(s.id)}
                            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-expense"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* Sheet crear/editar límite */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingBudget ? 'Editar límite mensual' : 'Nuevo límite mensual'}
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <Select
            label="Categoría"
            required
            value={categoryId}
            disabled={Boolean(editingBudget)}
            onChange={setCategoryId}
            options={expenseCategoryOptions}
          />

          <Input
            label={`Límite mensual (${currency})`}
            inputMode="decimal"
            placeholder="Ej: 25.000"
            value={limitAmount}
            onChange={(e) => setLimitAmount(formatMoneyInputLive(e.target.value))}
            required
          />

          {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

          <div className="flex gap-2 pt-1">
            {editingBudget && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={async () => {
                  await deleteBudget.mutateAsync(editingBudget.id)
                  setSheetOpen(false)
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
            <Button type="submit" block size="lg" disabled={saveBudget.isPending}>
              {saveBudget.isPending ? 'Guardando…' : 'Guardar límite'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}

function RuleBox({
  label,
  target,
  pct,
  cents,
  currency,
  tone,
}: {
  label: string
  target: string
  pct: number
  cents: number
  currency: 'ARS' | 'USD'
  tone: string
}) {
  return (
    <div className="rounded-2xl bg-background/70 p-3">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className={cn('mt-0.5 text-xl font-extrabold', tone)}>
        <AnimatedNumber value={pct} suffix="%" />
      </p>
      <p className="text-[11px] font-medium text-foreground">
        <AnimatedMoney cents={cents} currency={currency} />
      </p>
      <p className="text-[10px] text-muted-foreground">{target}</p>
    </div>
  )
}
