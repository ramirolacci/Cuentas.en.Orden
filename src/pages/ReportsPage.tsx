import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, BarChart3, Download, Info, Sparkles, TrendingUp } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MonthSwitcher } from '@/components/MonthSwitcher'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAccounts, useCategories, useHousehold, useTransactions } from '@/hooks/useHouseholdData'
import { calculateMonthlySummary, toMonthKey } from '@/lib/finance'
import { buildMonthlyTrend, buildTransactionsCsv, downloadCsv, generateInsights } from '@/lib/phase5'
import { formatMoney } from '@/lib/money'
import { toast } from '@/stores/toast'
import { cn } from '@/lib/utils'

export function ReportsPage() {
  const [monthDate, setMonthDate] = useState(() => new Date())
  const [monthsRange, setMonthsRange] = useState<6 | 12>(6)
  const monthKey = toMonthKey(monthDate)

  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)

  const currency = household?.default_currency ?? 'ARS'

  const trend = useMemo(
    () => buildMonthlyTrend(transactions, monthDate, monthsRange, currency),
    [transactions, monthDate, monthsRange, currency],
  )

  const monthSummary = useMemo(
    () => calculateMonthlySummary(transactions, categories, monthKey, currency),
    [transactions, categories, monthKey, currency],
  )

  const insights = useMemo(
    () => generateInsights(transactions, categories, monthKey, currency),
    [transactions, categories, monthKey, currency],
  )

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(transactions, categories, accounts, members)
    downloadCsv(`cuentas-en-orden-${monthKey}.csv`, csv)
    toast.success('Archivo CSV descargado')
  }

  const formatAxis = (v: number) => {
    const abs = Math.abs(v)
    if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `${Math.round(v / 1_000)}k`
    return String(v)
  }

  const formatTooltipValue = (v: number | string | readonly (number | string)[] | undefined) => {
    const num = typeof v === 'number' ? v : Number(v ?? 0)
    return formatMoney(Math.round(num * 100), currency, { compact: true })
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Reportes"
        subtitle="Evolución, comparativas e insights"
        action={
          <div className="flex w-full items-center justify-between gap-2 md:w-auto">
            <MonthSwitcher date={monthDate} onChange={setMonthDate} />
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={transactions.length === 0}
              className="md:hidden"
            >
              <Download className="size-4" /> Exportar CSV
            </Button>
          </div>
        }
      />

      {/* Controles: rango + exportar (en desktop) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-surface-muted p-1">
          {([6, 12] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMonthsRange(r)}
              className={cn(
                'h-8 rounded-lg px-3 text-xs font-bold transition',
                monthsRange === r ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground',
              )}
            >
              Últimos {r} meses
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={handleExportCsv}
          disabled={transactions.length === 0}
          className="hidden md:inline-flex"
        >
          <Download className="size-4" /> Exportar CSV
        </Button>
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Todavía no hay datos para graficar"
          description="A medida que cargues tus gastos e ingresos vas a ver la evolución mes a mes, insights automáticos y comparativas."
        />
      ) : (
        <>
          {/* Insights automáticos */}
          {insights.length > 0 && (
            <Card>
              <CardHeader title="Insights del mes" action={<Sparkles className="size-4 text-brand" />} />
              <ul className="space-y-2.5">
                {insights.map((ins) => (
                  <li
                    key={ins.id}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl p-3',
                      ins.tone === 'positive'
                        ? 'bg-income/10'
                        : ins.tone === 'warning'
                          ? 'bg-warning/10'
                          : 'bg-surface-muted/80',
                    )}
                  >
                    <div
                      className={cn(
                        'mt-0.5 shrink-0',
                        ins.tone === 'positive'
                          ? 'text-income'
                          : ins.tone === 'warning'
                            ? 'text-warning'
                            : 'text-brand',
                      )}
                    >
                      {ins.tone === 'positive' ? (
                        <TrendingUp className="size-4" />
                      ) : ins.tone === 'warning' ? (
                        <AlertTriangle className="size-4" />
                      ) : (
                        <Info className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{ins.title}</p>
                      <p className="text-xs text-muted-foreground">{ins.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Gráficos principales lado a lado en escritorio */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Ingresos vs Gastos */}
            <Card>
              <CardHeader title="Ingresos vs. Gastos" />
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatAxis} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={formatTooltipValue}
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="income" name="Ingresos" fill="var(--income)" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name="Gastos" fill="var(--expense)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Evolución del ahorro neto */}
            <Card>
              <CardHeader title="Ahorro mensual (saldo neto)" />
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--brand)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatAxis} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={formatTooltipValue}
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="savings" name="Ahorro neto" stroke="var(--brand)" strokeWidth={2.5} fill="url(#savingsFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Distribución por categoría (dona) */}
          {monthSummary.byCategory.length > 0 && (
            <Card>
              <CardHeader title="Gastos del mes por categoría" />
              <div className="grid items-center gap-4 sm:grid-cols-2">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={monthSummary.byCategory.map((c) => ({
                          name: c.name,
                          value: Math.round(c.cents / 100),
                          color: c.color,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={2}
                      >
                        {monthSummary.byCategory.map((c) => (
                          <Cell key={c.categoryId ?? 'none'} fill={c.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={formatTooltipValue}
                        contentStyle={{
                          backgroundColor: 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <ul className="space-y-2">
                  {monthSummary.byCategory.slice(0, 6).map((c) => (
                    <li key={c.categoryId ?? 'none'} className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="truncate font-semibold">{c.name}</span>
                      </span>
                      <span className="tabular shrink-0 text-muted-foreground">
                        <strong className="text-foreground">{formatMoney(c.cents, currency, { compact: true })}</strong> ({c.percentage}%)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )}

          {/* Tabla comparativa mes a mes */}
          <Card>
            <CardHeader title="Detalle mes a mes" />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-2 font-semibold">Mes</th>
                    <th className="pb-2 text-right font-semibold">Ingresos</th>
                    <th className="pb-2 text-right font-semibold">Gastos</th>
                    <th className="pb-2 text-right font-semibold">Ahorro</th>
                    <th className="pb-2 text-right font-semibold">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular">
                  {[...trend].reverse().map((row) => (
                    <tr key={row.monthKey}>
                      <td className="py-2.5 font-semibold">
                        {row.label} {row.monthKey.slice(0, 4)}
                      </td>
                      <td className="py-2.5 text-right text-income">{formatMoney(row.incomeCents, currency, { compact: true })}</td>
                      <td className="py-2.5 text-right">{formatMoney(row.expenseCents, currency, { compact: true })}</td>
                      <td className={cn('py-2.5 text-right font-bold', row.savingsCents < 0 ? 'text-expense' : 'text-brand')}>
                        {formatMoney(row.savingsCents, currency, { compact: true })}
                      </td>
                      <td className="py-2.5 text-right text-muted-foreground">{row.savingsRatePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
