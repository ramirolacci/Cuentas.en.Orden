import { useMemo, useState } from 'react'
import { ArrowLeftRight, Plus, Search, X } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MonthSwitcher } from '@/components/MonthSwitcher'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useAccounts, useCategories, useHousehold, useTransactions } from '@/hooks/useHouseholdData'
import { filterTransactions, groupTransactionsByDate, toMonthKey } from '@/lib/finance'
import { formatMoney } from '@/lib/money'
import type { TransactionType } from '@/lib/types'
import { useUiStore } from '@/stores/ui'
import { cn } from '@/lib/utils'

const TYPE_PILLS: { value: TransactionType | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'transfer', label: 'Transferencias' },
]

export function TransactionsPage() {
  const [monthDate, setMonthDate] = useState(() => new Date())
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all')
  const [accountFilter, setAccountFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const monthKey = toMonthKey(monthDate)
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: categories = [] } = useCategories(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)

  const { openNewTx, openEditTx } = useUiStore()

  const filtered = useMemo(
    () =>
      filterTransactions(
        transactions,
        {
          monthKey,
          search,
          type: typeFilter,
          accountId: accountFilter || undefined,
          categoryId: categoryFilter || undefined,
        },
        categories,
        accounts,
      ),
    [transactions, monthKey, search, typeFilter, accountFilter, categoryFilter, categories, accounts],
  )

  const groups = useMemo(() => groupTransactionsByDate(filtered), [filtered])
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])
  const memMap = useMemo(() => new Map(members.map((m) => [m.user_id, m])), [members])

  const filteredTotal = useMemo(() => {
    let total = 0
    for (const tx of filtered) {
      if (tx.type === 'income') total += tx.amount_cents
      else if (tx.type === 'expense') total -= tx.amount_cents
    }
    return total
  }, [filtered])

  const hasFilters = Boolean(search || typeFilter !== 'all' || accountFilter || categoryFilter)

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader title="Movimientos" action={<MonthSwitcher date={monthDate} onChange={setMonthDate} />} />

      {/* Buscador y filtros (en desktop se alinean en una barra horizontal) */}
      <div className="space-y-3 lg:flex lg:items-center lg:gap-3 lg:space-y-0">
        <div className="relative lg:flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nota, categoría, cuenta o monto…"
            className="h-12 w-full rounded-xl border border-border bg-surface pl-12 pr-10 text-[15px] placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 lg:h-11 lg:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-surface-muted"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Filtros por cuenta y categoría */}
        <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
          <select
            aria-label="Filtrar por cuenta"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground focus:border-brand focus:outline-none lg:h-11 lg:min-w-44"
          >
            <option value="">Todas las cuentas</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground focus:border-brand focus:outline-none lg:h-11 lg:min-w-44"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtros por tipo */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TYPE_PILLS.map((pill) => (
          <button
            key={pill.value}
            type="button"
            onClick={() => setTypeFilter(pill.value)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
              typeFilter === pill.value
                ? 'bg-brand text-brand-foreground'
                : 'border border-border bg-surface text-muted-foreground hover:text-foreground',
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Resumen de resultados */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span>
            {filtered.length} {filtered.length === 1 ? 'movimiento' : 'movimientos'}
          </span>
          <span className="tabular font-semibold text-foreground">
            Neto: {formatMoney(filteredTotal, household?.default_currency ?? 'ARS', { compact: true, signed: true })}
          </span>
        </div>
      )}

      {/* Listado agrupado por día */}
      {groups.length > 0 ? (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.date}>
              <p className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground capitalize">
                {group.label}
              </p>
              <Card className="divide-y divide-border py-1">
                {group.items.map((tx) => (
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
              </Card>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ArrowLeftRight}
          title={hasFilters ? 'No encontramos resultados' : 'Todavía no hay movimientos'}
          description={
            hasFilters
              ? 'Probá limpiar los filtros o cambiar de mes.'
              : 'Tocá el botón + para cargar tu primer gasto o ingreso. Lleva menos de 5 segundos.'
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setTypeFilter('all')
                  setAccountFilter('')
                  setCategoryFilter('')
                }}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Button onClick={openNewTx}>
                <Plus className="size-4" /> Cargar movimiento
              </Button>
            )
          }
        />
      )}
    </div>
  )
}
