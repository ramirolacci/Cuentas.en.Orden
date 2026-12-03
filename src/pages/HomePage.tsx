import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarClock, ChevronRight, Handshake, Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MonthSwitcher } from '@/components/MonthSwitcher'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { AnimatedMoney, AnimatedNumber } from '@/components/ui/AnimatedValue'
import { EmptyState } from '@/components/ui/EmptyState'
import { CategoryIcon } from '@/components/CategoryIcon'
import { AccountAvatar } from '@/components/AccountAvatar'
import { UserAvatar } from '@/components/UserAvatar'
import { Logo } from '@/components/layout/AppShell'
import { Amount } from '@/components/ui/Amount'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useAuth } from '@/lib/auth'
import {
  useAccounts,
  useBudgets,
  useCategories,
  useHousehold,
  useRecurringRules,
  useSaveTransaction,
  useSavingsGoals,
  useSettlements,
  useTransactions,
} from '@/hooks/useHouseholdData'
import {
  calculateAccountBalance,
  calculateMonthlySummary,
  filterTransactions,
  todayIso,
  toMonthKey,
} from '@/lib/finance'
import { getMonthlyRecurringStatus } from '@/lib/phase2'
import { calculateBudgetReport, calculateCoupleBalance } from '@/lib/phase3'
import { calculateGoalProgress } from '@/lib/phase4'
import { formatMoney } from '@/lib/money'
import { useUiStore } from '@/stores/ui'
import { cn } from '@/lib/utils'

export function HomePage() {
  const [monthDate, setMonthDate] = useState(() => new Date())
  const monthKey = toMonthKey(monthDate)
  const monthLabel = format(monthDate, 'MMMM yyyy', { locale: es })

  const { user } = useAuth()
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const currentMember = members.find((m) => m.user_id === user?.id)
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)
  const { data: recurringRules = [] } = useRecurringRules(household?.id)
  const { data: budgets = [] } = useBudgets(household?.id)
  const { data: settlements = [] } = useSettlements(household?.id)
  const { data: goals = [] } = useSavingsGoals(household?.id)
  const saveTx = useSaveTransaction(household?.id)

  const { openNewTx, openEditTx, openProfile } = useUiStore()
  const today = todayIso()

  const currency = household?.default_currency ?? 'ARS'
  const summary = useMemo(
    () => calculateMonthlySummary(transactions, categories, monthKey, currency),
    [transactions, categories, monthKey, currency],
  )

  const budgetReport = useMemo(
    () => calculateBudgetReport(budgets, transactions, categories, monthKey, currency),
    [budgets, transactions, categories, monthKey, currency],
  )

  const coupleReport = useMemo(
    () => calculateCoupleBalance(members, transactions, settlements, monthKey, currency),
    [members, transactions, settlements, monthKey, currency],
  )

  const pendingBills = useMemo(
    () =>
      getMonthlyRecurringStatus(recurringRules, transactions, monthKey, today)
        .items.filter((i) => i.status !== 'paid')
        .slice(0, 4),
    [recurringRules, transactions, monthKey, today],
  )

  const recent = useMemo(
    () => filterTransactions(transactions, { monthKey }).slice(0, 8),
    [transactions, monthKey],
  )

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])
  const memMap = useMemo(() => new Map(members.map((m) => [m.user_id, m])), [members])

  const heroCard = (
    <div
      data-anim="hero"
      className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-brand p-5 text-brand-foreground shadow-float lg:h-full lg:p-6"
    >
      <div className="absolute -right-10 -top-10 size-44 rounded-full bg-accent/25" />
      <div className="absolute -bottom-16 right-10 size-32 rounded-full bg-white/8" />
      <div className="relative">
        <p className="text-sm font-medium capitalize opacity-85">{monthLabel} · Saldo del mes</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl xl:text-5xl">
          <AnimatedMoney cents={summary.netCents} currency={currency} />
        </p>
      </div>
      <div className="relative mt-5 grid grid-cols-2 gap-3">
        <Stat icon={<TrendingUp className="size-4" />} label="Ingresos" cents={summary.incomeCents} currency={currency} />
        <Stat icon={<TrendingDown className="size-4" />} label="Gastos" cents={summary.expenseCents} currency={currency} />
      </div>
    </div>
  )

  const budgetCard = budgetReport.items.length > 0 && (
    <Link to="/presupuestos" className="block">
      <Card className="transition hover:border-brand/50">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="text-sm font-bold">Presupuesto del mes</p>
          <p className="text-sm font-semibold text-muted-foreground">
            <AnimatedNumber value={budgetReport.totalPercentage} suffix="% usado" />
          </p>
        </div>
        <Progress value={budgetReport.totalSpentCents} max={budgetReport.totalLimitCents} label="Presupuesto del mes" />
        <p className="tabular mt-2 text-xs text-muted-foreground">
          {budgetReport.totalSpentCents <= budgetReport.totalLimitCents
            ? `Quedan ${formatMoney(budgetReport.totalLimitCents - budgetReport.totalSpentCents, currency, { compact: true })} de ${formatMoney(budgetReport.totalLimitCents, currency, { compact: true })}`
            : `Excedido por ${formatMoney(budgetReport.totalSpentCents - budgetReport.totalLimitCents, currency, { compact: true })}`}
        </p>
      </Card>
    </Link>
  )

  const coupleCard =
    coupleReport.transfers.length > 0 &&
    (() => {
      const tr = coupleReport.transfers[0]!
      const from = memMap.get(tr.fromUserId)?.profile.display_name ?? 'Integrante'
      const to = memMap.get(tr.toUserId)?.profile.display_name ?? 'Integrante'
      return (
        <Link to="/presupuestos?tab=pareja" className="block">
          <Card className="flex items-center gap-3 border-brand/30 bg-brand-soft/30 transition hover:border-brand">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground">
              <Handshake className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground">Cuentas en pareja</p>
              <p className="truncate text-sm font-bold">
                {from} le debe{' '}
                <span className="tabular text-brand">{formatMoney(tr.amountCents, currency, { compact: true })}</span> a{' '}
                {to}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-brand" />
          </Card>
        </Link>
      )
    })()

  const accountsCard = accounts.length > 0 && (
    <Card className="lg:h-full">
      <CardHeader
        title="Cuentas"
        action={
          <Link to="/cuentas" className="flex items-center text-sm font-semibold text-brand">
            Gestionar <ChevronRight className="size-4" />
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
        {accounts.map((acc) => {
          const bal = calculateAccountBalance(acc, transactions)
          return (
            <Link
              key={acc.id}
              to="/cuentas"
              className="rounded-2xl border border-border bg-background/60 p-3 transition hover:border-brand/50"
            >
              <div className="flex items-center gap-2">
                <AccountAvatar icon={acc.icon} color={acc.color} type={acc.type} size="sm" />
                <p className="truncate text-xs font-semibold text-muted-foreground">{acc.name}</p>
              </div>
              <p className="mt-1.5 text-base font-bold">
                <AnimatedMoney cents={bal} currency={acc.currency} />
              </p>
            </Link>
          )
        })}
      </div>
    </Card>
  )

  const upcomingCard = pendingBills.length > 0 && (
    <Card>
      <CardHeader
        title="Próximos vencimientos"
        action={
          <Link to="/fijos" className="flex items-center text-sm font-semibold text-brand">
            Ver fijos <ChevronRight className="size-4" />
          </Link>
        }
      />
      <ul className="divide-y divide-border">
        {pendingBills.map((item) => {
          const cat = item.rule.category_id ? catMap.get(item.rule.category_id) : undefined
          const dueText =
            item.daysUntilDue < 0
              ? `Vencido hace ${Math.abs(item.daysUntilDue)} d`
              : item.daysUntilDue === 0
                ? 'Vence hoy'
                : item.daysUntilDue === 1
                  ? 'Vence mañana'
                  : `Vence en ${item.daysUntilDue} días`
          return (
            <li key={item.rule.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <CategoryIcon icon={cat?.icon ?? 'receipt'} color={cat?.color ?? '#1d5c63'} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.rule.name}</p>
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
              <Amount cents={item.rule.amount_cents} currency={item.rule.currency} />
              <Button
                size="sm"
                variant="secondary"
                disabled={saveTx.isPending}
                onClick={() =>
                  saveTx.mutate({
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
              >
                Pagar
              </Button>
            </li>
          )
        })}
      </ul>
    </Card>
  )

  const topCategoriesCard = summary.byCategory.length > 0 && (
    <Card>
      <CardHeader
        title="En qué gastaron"
        action={
          <Link to="/reportes" className="flex items-center text-sm font-semibold text-brand">
            Ver reportes <ChevronRight className="size-4" />
          </Link>
        }
      />
      <ul className="space-y-3">
        {summary.byCategory.slice(0, 5).map((item) => (
          <li key={item.categoryId ?? 'none'} className="flex items-center gap-3">
            <CategoryIcon icon={item.icon} color={item.color} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-semibold">{item.name}</p>
                <p className="text-sm font-bold">
                  <AnimatedMoney cents={item.cents} currency={currency} />
                </p>
              </div>
              <Progress
                value={item.percentage}
                max={100}
                barColor={item.color}
                label={item.name}
                className="mt-1.5 h-1.5"
              />
            </div>
            <AnimatedNumber
              value={item.percentage}
              suffix="%"
              className="w-9 text-right text-xs font-semibold text-muted-foreground"
            />
          </li>
        ))}
      </ul>
    </Card>
  )

  const goalsCard = goals.length > 0 && (
    <Card>
      <CardHeader
        title="Metas de ahorro"
        action={
          <Link to="/metas" className="flex items-center text-sm font-semibold text-brand">
            Ver metas <ChevronRight className="size-4" />
          </Link>
        }
      />
      <ul className="space-y-3">
        {goals.slice(0, 3).map((g) => {
          const p = calculateGoalProgress(g, today)
          return (
            <li key={g.id} className="flex items-center gap-3">
              <CategoryIcon icon={g.icon} color={g.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{g.name}</p>
                  <p className="text-xs font-bold text-muted-foreground">
                    <AnimatedNumber value={p.percentage} suffix="%" />
                  </p>
                </div>
                <Progress
                  value={p.percentage}
                  max={100}
                  barColor={g.color}
                  label={g.name}
                  className="mt-1.5 h-1.5"
                />
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )

  const recentCard = (
    <Card>
      <CardHeader
        title="Últimos movimientos"
        action={
          recent.length > 0 ? (
            <Link to="/movimientos" className="flex items-center text-sm font-semibold text-brand">
              Ver todo <ChevronRight className="size-4" />
            </Link>
          ) : undefined
        }
      />
      {recent.length > 0 ? (
        <div className="divide-y divide-border">
          {recent.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              category={tx.category_id ? catMap.get(tx.category_id) : undefined}
              account={accMap.get(tx.account_id)}
              toAccount={tx.to_account_id ? accMap.get(tx.to_account_id) : undefined}
              member={memMap.get(tx.paid_by)}
              onClick={() => openEditTx(tx)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Wallet}
          title="Sin movimientos este mes"
          description="Cargá un gasto o un ingreso para empezar a ver tus números reales."
          action={
            <Button onClick={openNewTx}>
              <Plus className="size-4" /> Cargar movimiento
            </Button>
          }
        />
      )}
    </Card>
  )

  return (
    <div className="space-y-4 lg:space-y-5 animate-fade-up">
      {/* Barra superior compacta solo en móvil: logo + acceso rápido a Mi perfil */}
      <div className="flex items-center justify-between pt-4 md:hidden">
        <Logo />
        <button
          type="button"
          onClick={openProfile}
          aria-label="Abrir mi perfil"
          className="rounded-full p-0.5 transition active:scale-95"
        >
          <UserAvatar
            name={currentMember?.profile.display_name ?? user?.displayName ?? 'Usuario'}
            color={currentMember?.profile.avatar_color ?? '#1d5c63'}
            avatarUrl={currentMember?.profile.avatar_url ?? null}
            size="sm"
          />
        </button>
      </div>

      <PageHeader
        subtitle={household?.name ?? 'Nuestro hogar'}
        title="Resumen"
        action={<MonthSwitcher date={monthDate} onChange={setMonthDate} />}
      />

      {/* Móvil (< lg): columna única idéntica a la app móvil */}
      <div className="space-y-4 lg:hidden">
        {heroCard}
        {budgetCard}
        {coupleCard}
        {accountsCard}
        {upcomingCard}
        {topCategoriesCard}
        {goalsCard}
        {recentCard}
      </div>

      {/* Escritorio (≥ lg): dashboard multi-columna de ancho completo */}
      <div className="hidden space-y-5 lg:block">
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-5">{heroCard}</div>
          <div className="col-span-7 flex flex-col gap-5">
            {accountsCard}
            {(budgetCard || coupleCard) && (
              <div className={cn('grid gap-5', budgetCard && coupleCard ? 'grid-cols-2' : 'grid-cols-1')}>
                {budgetCard}
                {coupleCard}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-12 items-start gap-5">
          <div className="col-span-7 space-y-5">
            {recentCard}
            {upcomingCard}
          </div>
          <div className="col-span-5 space-y-5">
            {topCategoriesCard}
            {goalsCard}
          </div>
        </div>
      </div>
    </div>
  )
}

function Stat({
  icon,
  label,
  cents,
  currency,
}: {
  icon: React.ReactNode
  label: string
  cents: number
  currency: 'ARS' | 'USD'
}) {
  return (
    <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
      <p className="flex items-center gap-1.5 text-xs font-medium opacity-90">
        {icon} {label}
      </p>
      <p className="mt-0.5 text-base font-bold xl:text-lg">
        <AnimatedMoney cents={cents} currency={currency} />
      </p>
    </div>
  )
}
