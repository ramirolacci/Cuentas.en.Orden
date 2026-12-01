import { format, isToday, isYesterday, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Currency } from './money'
import type { Account, Category, Transaction, TransactionType } from './types'

/**
 * Calcula el saldo actual de una cuenta en centavos a partir de su saldo inicial
 * y todos los movimientos que la afectan (gastos, ingresos y transferencias).
 */
export function calculateAccountBalance(account: Account, transactions: Transaction[]): number {
  let balance = account.initial_balance_cents
  for (const tx of transactions) {
    if (tx.account_id === account.id) {
      if (tx.type === 'income') balance += tx.amount_cents
      else if (tx.type === 'expense') balance -= tx.amount_cents
      else if (tx.type === 'transfer') balance -= tx.amount_cents
    }
    if (tx.type === 'transfer' && tx.to_account_id === account.id) {
      balance += tx.to_amount_cents ?? tx.amount_cents
    }
  }
  return balance
}

/** Devuelve la clave de mes "YYYY-MM" para una fecha. */
export function toMonthKey(date: Date): string {
  return format(date, 'yyyy-MM')
}

/** Devuelve la fecha de hoy en formato "YYYY-MM-DD" (zona horaria local). */
export function todayIso(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export interface CategoryBreakdown {
  categoryId: string | null
  name: string
  icon: string
  color: string
  cents: number
  percentage: number
}

export interface MonthlySummary {
  incomeCents: number
  expenseCents: number
  netCents: number
  count: number
  byCategory: CategoryBreakdown[]
}

/**
 * Resume ingresos, gastos, saldo neto y desglose por categoría para un mes ("YYYY-MM")
 * y una moneda dada. Ignora transferencias entre cuentas propias.
 */
export function calculateMonthlySummary(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  currency: Currency = 'ARS',
): MonthlySummary {
  const catMap = new Map(categories.map((c) => [c.id, c]))
  let incomeCents = 0
  let expenseCents = 0
  let count = 0
  const spentByCat = new Map<string, number>()

  for (const tx of transactions) {
    if (!tx.occurred_on.startsWith(monthKey)) continue
    if (tx.currency !== currency) continue
    count += 1
    if (tx.type === 'income') {
      incomeCents += tx.amount_cents
    } else if (tx.type === 'expense') {
      expenseCents += tx.amount_cents
      const key = tx.category_id ?? '__none__'
      spentByCat.set(key, (spentByCat.get(key) ?? 0) + tx.amount_cents)
    }
  }

  const byCategory: CategoryBreakdown[] = Array.from(spentByCat.entries())
    .map(([key, cents]) => {
      const cat = key === '__none__' ? undefined : catMap.get(key)
      return {
        categoryId: cat?.id ?? null,
        name: cat?.name ?? 'Sin categoría',
        icon: cat?.icon ?? 'sparkles',
        color: cat?.color ?? '#6b7280',
        cents,
        percentage: expenseCents > 0 ? Math.round((cents / expenseCents) * 100) : 0,
      }
    })
    .sort((a, b) => b.cents - a.cents)

  return {
    incomeCents,
    expenseCents,
    netCents: incomeCents - expenseCents,
    count,
    byCategory,
  }
}

export interface TransactionFilters {
  monthKey?: string
  search?: string
  type?: TransactionType | 'all'
  accountId?: string
  categoryId?: string
}

/** Filtra y ordena movimientos (más recientes primero). */
export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
  categories: Category[] = [],
  accounts: Account[] = [],
): Transaction[] {
  const q = filters.search?.trim().toLowerCase() ?? ''
  const catMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]))
  const accMap = new Map(accounts.map((a) => [a.id, a.name.toLowerCase()]))

  return transactions
    .filter((tx) => {
      if (filters.monthKey && !tx.occurred_on.startsWith(filters.monthKey)) return false
      if (filters.type && filters.type !== 'all' && tx.type !== filters.type) return false
      if (filters.accountId && tx.account_id !== filters.accountId && tx.to_account_id !== filters.accountId) {
        return false
      }
      if (filters.categoryId && tx.category_id !== filters.categoryId) return false
      if (q) {
        const note = tx.note?.toLowerCase() ?? ''
        const cat = tx.category_id ? (catMap.get(tx.category_id) ?? '') : ''
        const acc = accMap.get(tx.account_id) ?? ''
        const amountStr = String(tx.amount_cents / 100)
        if (!note.includes(q) && !cat.includes(q) && !acc.includes(q) && !amountStr.includes(q)) {
          return false
        }
      }
      return true
    })
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || b.created_at.localeCompare(a.created_at))
}

export interface DateGroup {
  date: string
  label: string
  items: Transaction[]
}

/** Agrupa movimientos por fecha con etiquetas legibles en español. */
export function groupTransactionsByDate(transactions: Transaction[]): DateGroup[] {
  const groups = new Map<string, Transaction[]>()
  for (const tx of transactions) {
    const list = groups.get(tx.occurred_on) ?? []
    list.push(tx)
    groups.set(tx.occurred_on, list)
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => {
      const parsed = parseISO(date)
      let label: string
      if (isToday(parsed)) label = 'Hoy'
      else if (isYesterday(parsed)) label = 'Ayer'
      else label = format(parsed, "EEEE d 'de' MMM", { locale: es })
      return { date, label, items }
    })
}

/** Devuelve iniciales para el avatar de un miembro ("Ramiro Lacci" -> "RL"). */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}
