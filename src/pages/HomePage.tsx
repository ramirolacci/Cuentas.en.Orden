import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarClock, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Amount } from '@/components/ui/Amount'
import { Progress } from '@/components/ui/Progress'
import { CategoryIcon } from '@/components/CategoryIcon'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { demoSummary, demoTransactions, demoUpcoming } from '@/features/demo/sampleData'

export function HomePage() {
  const month = format(new Date(), 'MMMM yyyy', { locale: es })
  const { incomeCents, expenseCents, budgetCents } = demoSummary
  const available = incomeCents - expenseCents

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader subtitle="¡Hola! 👋" title="Resumen del mes" />

      <PreviewBanner />

      {/* Tarjeta principal */}
      <div className="relative overflow-hidden rounded-3xl bg-brand p-5 text-brand-foreground shadow-float">
        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-10 size-32 rounded-full bg-white/5" />
        <p className="text-sm font-medium capitalize opacity-80">{month} · Disponible</p>
        <p className="tabular mt-1 text-4xl font-extrabold tracking-tight">{formatMoney(available, 'ARS', { compact: true })}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Stat icon={<TrendingUp className="size-4" />} label="Ingresos" cents={incomeCents} />
          <Stat icon={<TrendingDown className="size-4" />} label="Gastos" cents={expenseCents} />
        </div>
      </div>

      {/* Presupuesto global */}
      <Card>
        <div className="mb-2 flex items-baseline justify-between">
          <p className="text-sm font-semibold">Presupuesto del mes</p>
          <p className="text-sm text-muted-foreground tabular">
            {Math.round((expenseCents / budgetCents) * 100)}% usado
          </p>
        </div>
        <Progress value={expenseCents} max={budgetCents} label="Presupuesto del mes" />
        <p className="mt-2 text-xs text-muted-foreground tabular">
          Quedan {formatMoney(budgetCents - expenseCents, 'ARS', { compact: true })} de{' '}
          {formatMoney(budgetCents, 'ARS', { compact: true })}
        </p>
      </Card>

      {/* Vencimientos */}
      <Card>
        <CardHeader title="Próximos vencimientos" action={<SeeAll />} />
        <ul className="space-y-3">
          {demoUpcoming.map((u) => (
            <li key={u.id} className="flex items-center gap-3">
              <CategoryIcon icon={u.icon} color={u.color} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{u.name}</p>
                <p className={cn('flex items-center gap-1 text-xs', u.dueInDays <= 3 ? 'text-warning' : 'text-muted-foreground')}>
                  <CalendarClock className="size-3.5" />
                  {u.dueInDays === 1 ? 'Vence mañana' : `Vence en ${u.dueInDays} días`}
                </p>
              </div>
              <Amount cents={u.cents} />
            </li>
          ))}
        </ul>
      </Card>

      {/* Últimos movimientos */}
      <Card>
        <CardHeader title="Últimos movimientos" action={<SeeAll />} />
        <ul className="divide-y divide-border">
          {demoTransactions.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <CategoryIcon icon={t.icon} color={t.color} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{t.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.category} · {t.when}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Amount cents={t.cents} tone={t.kind} />
                <span className="grid size-5 place-items-center rounded-full bg-surface-muted text-[10px] font-bold text-muted-foreground">
                  {t.who}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

function Stat({ icon, label, cents }: { icon: React.ReactNode; label: string; cents: number }) {
  return (
    <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
      <p className="flex items-center gap-1.5 text-xs font-medium opacity-90">
        {icon} {label}
      </p>
      <p className="tabular mt-0.5 text-lg font-bold">{formatMoney(cents, 'ARS', { compact: true })}</p>
    </div>
  )
}

function SeeAll() {
  return (
    <button className="flex items-center text-sm font-semibold text-brand">
      Ver todo <ChevronRight className="size-4" />
    </button>
  )
}

export function PreviewBanner() {
  return (
    <div className="rounded-2xl border border-dashed border-brand/40 bg-brand-soft/40 px-4 py-3 text-xs text-foreground">
      <strong>Vista previa (Fase 0):</strong> estos datos son de ejemplo. En la Fase 1 se conectan tus datos reales.
    </div>
  )
}
