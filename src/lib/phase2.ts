import { addDays, addMonths, differenceInCalendarDays, format, getDaysInMonth, parseISO } from 'date-fns'
import { splitByWeights } from './money'
import type { Account, RecurringRule, Transaction } from './types'

/**
 * Devuelve la fecha "YYYY-MM-DD" para un día del mes dado,
 * ajustando días 29/30/31 al último día del mes si el mes es más corto (ej. febrero).
 */
export function getDueDateForMonth(dayOfMonth: number, monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr) // 1..12
  const maxDay = getDaysInMonth(new Date(year, month - 1, 1))
  const clamped = Math.min(Math.max(1, dayOfMonth), maxDay)
  return `${yearStr}-${monthStr}-${String(clamped).padStart(2, '0')}`
}

export type RecurringStatusKind = 'paid' | 'overdue' | 'due_soon' | 'upcoming'

export interface MonthlyRecurringItem {
  rule: RecurringRule
  dueDate: string
  daysUntilDue: number
  status: RecurringStatusKind
  paidTransaction: Transaction | null
}

export interface MonthlyRecurringSummary {
  items: MonthlyRecurringItem[]
  plannedExpenseCents: number
  paidExpenseCents: number
  pendingExpenseCents: number
  pendingCount: number
}

/**
 * Calcula el estado de todos los gastos/ingresos fijos activos para un mes ("YYYY-MM").
 */
export function getMonthlyRecurringStatus(
  rules: RecurringRule[],
  transactions: Transaction[],
  monthKey: string,
  todayIso: string,
): MonthlyRecurringSummary {
  const paidByRule = new Map<string, Transaction>()
  for (const tx of transactions) {
    if (tx.recurring_rule_id && tx.recurring_period === monthKey) {
      paidByRule.set(tx.recurring_rule_id, tx)
    }
  }

  const today = parseISO(todayIso)
  const items: MonthlyRecurringItem[] = rules
    .filter((r) => r.active)
    .map((rule) => {
      const dueDate = getDueDateForMonth(rule.day_of_month, monthKey)
      const daysUntilDue = differenceInCalendarDays(parseISO(dueDate), today)
      const paidTransaction = paidByRule.get(rule.id) ?? null

      let status: RecurringStatusKind
      if (paidTransaction) status = 'paid'
      else if (daysUntilDue < 0) status = 'overdue'
      else if (daysUntilDue <= 5) status = 'due_soon'
      else status = 'upcoming'

      return { rule, dueDate, daysUntilDue, status, paidTransaction }
    })
    .sort((a, b) => a.rule.day_of_month - b.rule.day_of_month || a.rule.name.localeCompare(b.rule.name))

  let plannedExpenseCents = 0
  let paidExpenseCents = 0
  let pendingExpenseCents = 0
  let pendingCount = 0

  for (const item of items) {
    if (item.rule.type === 'expense') {
      plannedExpenseCents += item.rule.amount_cents
      if (item.status === 'paid') paidExpenseCents += item.paidTransaction!.amount_cents
      else pendingExpenseCents += item.rule.amount_cents
    }
    if (item.status !== 'paid') pendingCount += 1
  }

  return { items, plannedExpenseCents, paidExpenseCents, pendingExpenseCents, pendingCount }
}

// =========================================================================
// Tarjetas de crédito y compras en cuotas
// =========================================================================

export interface PlannedInstallment {
  number: number
  total: number
  amountCents: number
  occurredOn: string
}

/**
 * Divide una compra en N cuotas exactas (sin perder centavos) y calcula
 * la fecha de cada cuota mes a mes a partir de la fecha de compra.
 */
export function buildInstallmentPlan(
  totalCents: number,
  installments: number,
  purchaseDateIso: string,
): PlannedInstallment[] {
  if (!Number.isInteger(installments) || installments < 1) {
    throw new Error('La cantidad de cuotas debe ser un entero >= 1')
  }
  const amounts = splitByWeights(totalCents, Array.from({ length: installments }, () => 1))
  const start = parseISO(purchaseDateIso)
  return amounts.map((amountCents, idx) => ({
    number: idx + 1,
    total: installments,
    amountCents,
    occurredOn: format(addMonths(start, idx), 'yyyy-MM-dd'),
  }))
}

export interface CardStatement {
  /** Clave del resumen "YYYY-MM" (mes del cierre) */
  cycleKey: string
  periodStart: string
  closingDate: string
  dueDate: string
  totalCents: number
  transactions: Transaction[]
}

/**
 * Calcula el resumen actual abierto + los próximos `monthsAhead` resúmenes proyectados
 * de una tarjeta de crédito según su día de cierre y día de vencimiento.
 */
export function calculateCardStatements(
  card: Account,
  transactions: Transaction[],
  referenceDateIso: string,
  monthsAhead = 3,
): CardStatement[] {
  const closingDay = card.closing_day ?? 25
  const dueDay = card.due_day ?? 5
  const ref = parseISO(referenceDateIso)
  const refMonthKey = format(ref, 'yyyy-MM')
  const thisMonthClosing = getDueDateForMonth(closingDay, refMonthKey)

  // Si ya pasó el cierre de este mes, el resumen abierto cierra el mes siguiente
  const baseMonth = referenceDateIso > thisMonthClosing ? addMonths(ref, 1) : ref

  const cardTxs = transactions.filter((t) => t.account_id === card.id && t.type === 'expense')

  const statements: CardStatement[] = []
  for (let i = 0; i <= monthsAhead; i++) {
    const cycleDate = addMonths(baseMonth, i)
    const cycleKey = format(cycleDate, 'yyyy-MM')
    const closingDate = getDueDateForMonth(closingDay, cycleKey)

    const prevCycleKey = format(addMonths(cycleDate, -1), 'yyyy-MM')
    const prevClosing = getDueDateForMonth(closingDay, prevCycleKey)
    const periodStart = format(addDays(parseISO(prevClosing), 1), 'yyyy-MM-dd')

    // Si el vencimiento es un día menor o igual al cierre (ej. cierra 25, vence 5), cae el mes siguiente
    const dueMonthDate = dueDay <= closingDay ? addMonths(cycleDate, 1) : cycleDate
    const dueDate = getDueDateForMonth(dueDay, format(dueMonthDate, 'yyyy-MM'))

    const included = cardTxs
      .filter((t) => t.occurred_on >= periodStart && t.occurred_on <= closingDate)
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))

    const totalCents = included.reduce((acc, t) => acc + t.amount_cents, 0)
    statements.push({ cycleKey, periodStart, closingDate, dueDate, totalCents, transactions: included })
  }

  return statements
}
