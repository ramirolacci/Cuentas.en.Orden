import { format, parseISO, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatMoney, type Currency } from './money'
import { SPLIT_MODE_LABELS, type Account, type Category, type HouseholdMember, type Transaction } from './types'

export interface MonthlyTrendPoint {
  monthKey: string
  label: string
  incomeCents: number
  expenseCents: number
  savingsCents: number
  savingsRatePct: number
  /** Valores en unidades (pesos/dólares) para graficar en Recharts */
  income: number
  expense: number
  savings: number
}

/**
 * Construye la serie mensual de los últimos `monthsCount` meses terminando en `endMonthDate`.
 */
export function buildMonthlyTrend(
  transactions: Transaction[],
  endMonthDate: Date,
  monthsCount = 6,
  currency: Currency = 'ARS',
): MonthlyTrendPoint[] {
  const keys: { monthKey: string; label: string }[] = []
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = subMonths(endMonthDate, i)
    keys.push({
      monthKey: format(d, 'yyyy-MM'),
      label: format(d, 'MMM', { locale: es }).replace('.', ''),
    })
  }

  const map = new Map(keys.map((k) => [k.monthKey, { incomeCents: 0, expenseCents: 0 }]))

  for (const tx of transactions) {
    if (tx.currency !== currency || tx.type === 'transfer') continue
    const mk = tx.occurred_on.slice(0, 7)
    const bucket = map.get(mk)
    if (!bucket) continue
    if (tx.type === 'income') bucket.incomeCents += tx.amount_cents
    else if (tx.type === 'expense') bucket.expenseCents += tx.amount_cents
  }

  return keys.map(({ monthKey, label }) => {
    const { incomeCents, expenseCents } = map.get(monthKey)!
    const savingsCents = incomeCents - expenseCents
    const savingsRatePct = incomeCents > 0 ? Math.round((savingsCents / incomeCents) * 100) : 0
    return {
      monthKey,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      incomeCents,
      expenseCents,
      savingsCents,
      savingsRatePct,
      income: Math.round(incomeCents / 100),
      expense: Math.round(expenseCents / 100),
      savings: Math.round(savingsCents / 100),
    }
  })
}

export interface FinancialInsight {
  id: string
  tone: 'positive' | 'warning' | 'info'
  title: string
  detail: string
}

/**
 * Genera observaciones financieras automáticas para el mes elegido comparando contra meses previos.
 */
export function generateInsights(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  currency: Currency = 'ARS',
): FinancialInsight[] {
  const insights: FinancialInsight[] = []
  const focusDate = parseISO(`${monthKey}-01`)
  const prevKey = format(subMonths(focusDate, 1), 'yyyy-MM')
  const prev3Keys = [1, 2, 3].map((n) => format(subMonths(focusDate, n), 'yyyy-MM'))

  const catMap = new Map(categories.map((c) => [c.id, c.name]))

  let curIncome = 0
  let curExpense = 0
  let prevExpense = 0
  const curByCat = new Map<string, number>()
  const prev3ByCat = new Map<string, number>()

  for (const tx of transactions) {
    if (tx.currency !== currency || tx.type === 'transfer') continue
    const mk = tx.occurred_on.slice(0, 7)

    if (mk === monthKey) {
      if (tx.type === 'income') curIncome += tx.amount_cents
      else {
        curExpense += tx.amount_cents
        if (tx.category_id) curByCat.set(tx.category_id, (curByCat.get(tx.category_id) ?? 0) + tx.amount_cents)
      }
    } else if (tx.type === 'expense') {
      if (mk === prevKey) prevExpense += tx.amount_cents
      if (prev3Keys.includes(mk) && tx.category_id) {
        prev3ByCat.set(tx.category_id, (prev3ByCat.get(tx.category_id) ?? 0) + tx.amount_cents)
      }
    }
  }

  // 1. Tasa de ahorro del mes
  if (curIncome > 0) {
    const saved = curIncome - curExpense
    const rate = Math.round((saved / curIncome) * 100)
    if (rate >= 20) {
      insights.push({
        id: 'savings-great',
        tone: 'positive',
        title: `Están ahorrando el ${rate}% de sus ingresos`,
        detail: `Quedan ${formatMoney(saved, currency, { compact: true })} a favor este mes. Supera la meta del 20%.`,
      })
    } else if (rate > 0) {
      insights.push({
        id: 'savings-ok',
        tone: 'info',
        title: `Ahorro del mes: ${rate}%`,
        detail: `Llevan ${formatMoney(saved, currency, { compact: true })} a favor. La meta saludable recomendada es 20%.`,
      })
    } else {
      insights.push({
        id: 'savings-negative',
        tone: 'warning',
        title: 'Los gastos superaron los ingresos del mes',
        detail: `Déficit de ${formatMoney(-saved, currency, { compact: true })}. Revisá tus categorías principales.`,
      })
    }
  }

  // 2. Comparativa vs mes anterior
  if (prevExpense > 0 && curExpense > 0) {
    const diffPct = Math.round(((curExpense - prevExpense) / prevExpense) * 100)
    if (diffPct <= -5) {
      insights.push({
        id: 'mom-down',
        tone: 'positive',
        title: `Gastaron ${Math.abs(diffPct)}% menos que el mes pasado`,
        detail: `${formatMoney(curExpense, currency, { compact: true })} frente a ${formatMoney(prevExpense, currency, { compact: true })} del mes anterior.`,
      })
    } else if (diffPct >= 10) {
      insights.push({
        id: 'mom-up',
        tone: 'warning',
        title: `El gasto subió ${diffPct}% respecto al mes pasado`,
        detail: `${formatMoney(curExpense, currency, { compact: true })} frente a ${formatMoney(prevExpense, currency, { compact: true })} del mes anterior.`,
      })
    }
  }

  // 3. Categoría con mayor salto vs promedio de los últimos 3 meses
  let biggestJump: { name: string; pct: number; cur: number; avg: number } | null = null
  for (const [catId, curVal] of curByCat.entries()) {
    const prev3Total = prev3ByCat.get(catId) ?? 0
    if (prev3Total <= 0) continue
    const avg = Math.round(prev3Total / 3)
    const pct = Math.round(((curVal - avg) / avg) * 100)
    if (pct >= 20 && (!biggestJump || pct > biggestJump.pct)) {
      biggestJump = { name: catMap.get(catId) ?? 'Categoría', pct, cur: curVal, avg }
    }
  }
  if (biggestJump) {
    insights.push({
      id: 'cat-jump',
      tone: 'warning',
      title: `${biggestJump.name} subió ${biggestJump.pct}% sobre su promedio`,
      detail: `${formatMoney(biggestJump.cur, currency, { compact: true })} vs. promedio de ${formatMoney(biggestJump.avg, currency, { compact: true })}/mes.`,
    })
  }

  // 4. Categoría principal del mes
  if (curExpense > 0 && curByCat.size > 0) {
    const [topId, topVal] = Array.from(curByCat.entries()).sort((a, b) => b[1] - a[1])[0]!
    const share = Math.round((topVal / curExpense) * 100)
    insights.push({
      id: 'top-cat',
      tone: 'info',
      title: `Mayor gasto del mes: ${catMap.get(topId) ?? 'Sin categoría'} (${share}%)`,
      detail: `Representa ${formatMoney(topVal, currency, { compact: true })} del total gastado.`,
    })
  }

  return insights
}

// =========================================================================
// Exportación a CSV (compatible con Excel en español, con BOM UTF-8)
// =========================================================================

function csvEscape(value: string): string {
  if (/[",\n\r;]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
  accounts: Account[],
  members: HouseholdMember[],
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]))
  const accMap = new Map(accounts.map((a) => [a.id, a.name]))
  const memMap = new Map(members.map((m) => [m.user_id, m.profile.display_name]))

  const header = ['Fecha', 'Tipo', 'Categoría', 'Cuenta', 'Destino', 'Nota', 'Pagó', 'División', 'Moneda', 'Monto', 'Cuota']
  const typeLabel: Record<Transaction['type'], string> = {
    expense: 'Gasto',
    income: 'Ingreso',
    transfer: 'Transferencia',
  }

  const sorted = [...transactions].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
  const lines = [header.join(';')]

  for (const tx of sorted) {
    const signedCents = tx.type === 'expense' ? -tx.amount_cents : tx.amount_cents
    const amountStr = (signedCents / 100).toFixed(2).replace('.', ',')
    const cuota =
      tx.installment_number && tx.installment_total ? `${tx.installment_number}/${tx.installment_total}` : ''

    const row = [
      tx.occurred_on,
      typeLabel[tx.type],
      tx.category_id ? (catMap.get(tx.category_id) ?? '') : '',
      accMap.get(tx.account_id) ?? '',
      tx.to_account_id ? (accMap.get(tx.to_account_id) ?? '') : '',
      tx.note ?? '',
      memMap.get(tx.paid_by) ?? '',
      SPLIT_MODE_LABELS[tx.split_mode],
      tx.currency,
      amountStr,
      cuota,
    ]
    lines.push(row.map(csvEscape).join(';'))
  }

  return '\uFEFF' + lines.join('\r\n')
}

export function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
