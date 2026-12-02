import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowLeft, Calendar, CreditCard, Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useAccounts, useCategories, useHousehold, useTransactions } from '@/hooks/useHouseholdData'
import { todayIso } from '@/lib/finance'
import { calculateCardStatements } from '@/lib/phase2'
import { formatMoney } from '@/lib/money'
import { useUiStore } from '@/stores/ui'
import { cn } from '@/lib/utils'

export function CardsPage() {
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)
  const { openEditTx, openNewTx } = useUiStore()

  const cards = useMemo(() => accounts.filter((a) => a.type === 'credit_card'), [accounts])
  const [selectedCardId, setSelectedCardId] = useState<string>('')
  const [selectedCycleIdx, setSelectedCycleIdx] = useState(0)

  const activeCard = cards.find((c) => c.id === selectedCardId) ?? cards[0]
  const today = todayIso()

  const statements = useMemo(
    () => (activeCard ? calculateCardStatements(activeCard, transactions, today, 3) : []),
    [activeCard, transactions, today],
  )

  const activeStatement = statements[selectedCycleIdx] ?? statements[0]
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])
  const memMap = useMemo(() => new Map(members.map((m) => [m.user_id, m])), [members])

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="pt-4 md:hidden">
        <Link to="/mas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" /> Más
        </Link>
      </div>

      <PageHeader
        title="Tarjetas de crédito"
        subtitle="Resúmenes, cierres y proyección de cuotas"
        action={
          <Link to="/cuentas">
            <Button size="sm" variant="outline">
              <Plus className="size-4" /> Gestionar
            </Button>
          </Link>
        }
      />

      {cards.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Todavía no agregaste tarjetas"
          description="Creá una cuenta de tipo «Tarjeta de crédito» con su día de cierre y vencimiento para proyectar tus resúmenes y compras en cuotas."
          action={
            <Link to="/cuentas">
              <Button>
                <Plus className="size-4" /> Agregar tarjeta
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Selector de tarjeta (si hay más de 1) */}
          {cards.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {cards.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCardId(c.id)
                    setSelectedCycleIdx(0)
                  }}
                  className={cn(
                    'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition',
                    activeCard?.id === c.id
                      ? 'bg-brand text-brand-foreground'
                      : 'border border-border bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {/* Tarjeta visual con resumen abierto */}
          {activeCard && activeStatement && (
            <>
              <div
                data-anim="hero"
                className="relative overflow-hidden rounded-3xl p-5 text-white shadow-float"
                style={{ backgroundColor: activeCard.color }}
              >
                <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold opacity-90">{activeCard.name}</p>
                  <CreditCard className="size-5 opacity-80" />
                </div>
                <p className="mt-4 text-xs font-medium opacity-80">
                  {selectedCycleIdx === 0 ? 'Resumen actual' : 'Resumen proyectado'} · Cierra{' '}
                  {format(parseISO(activeStatement.closingDate), "d 'de' MMM", { locale: es })}
                </p>
                <p className="tabular mt-1 text-4xl font-extrabold tracking-tight">
                  {formatMoney(activeStatement.totalCents, activeCard.currency, { compact: true })}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium opacity-90">
                  <Calendar className="size-3.5" />
                  Vence el {format(parseISO(activeStatement.dueDate), "d 'de' MMMM yyyy", { locale: es })}
                </p>
              </div>

              {/* Proyección próximos resúmenes */}
              <Card>
                <CardHeader title="Proyección de resúmenes" />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {statements.map((st, idx) => (
                    <button
                      key={st.cycleKey}
                      type="button"
                      onClick={() => setSelectedCycleIdx(idx)}
                      className={cn(
                        'rounded-2xl border p-3 text-left transition',
                        selectedCycleIdx === idx
                          ? 'border-brand bg-brand-soft/40'
                          : 'border-border bg-background/60 hover:border-brand/40',
                      )}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground capitalize">
                        {format(parseISO(st.closingDate), 'MMM yy', { locale: es })}
                      </p>
                      <p className="tabular mt-1 text-base font-extrabold">
                        {formatMoney(st.totalCents, activeCard.currency, { compact: true })}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {st.transactions.length} {st.transactions.length === 1 ? 'consumo' : 'consumos'}
                      </p>
                    </button>
                  ))}
                </div>
              </Card>

              {/* Consumos del resumen seleccionado */}
              <Card>
                <CardHeader
                  title="Consumos del resumen"
                  action={
                    <Button size="sm" variant="ghost" onClick={openNewTx}>
                      <Plus className="size-4" /> Cargar
                    </Button>
                  }
                />
                {activeStatement.transactions.length > 0 ? (
                  <div className="divide-y divide-border">
                    {activeStatement.transactions.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        tx={tx}
                        category={tx.category_id ? catMap.get(tx.category_id) : undefined}
                        account={accMap.get(tx.account_id)}
                        member={memMap.get(tx.paid_by)}
                        onClick={() => openEditTx(tx)}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Sin consumos cargados en este período.
                  </p>
                )}
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
