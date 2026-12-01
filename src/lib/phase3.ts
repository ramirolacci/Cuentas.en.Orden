import { splitByWeights, type Currency } from './money'
import type { Budget, Category, HouseholdMember, Settlement, Transaction } from './types'

export type BudgetAlertLevel = 'ok' | 'warning' | 'exceeded'

export interface BudgetItemProgress {
  budget: Budget
  category: Category
  spentCents: number
  limitCents: number
  remainingCents: number
  percentage: number
  level: BudgetAlertLevel
}

export interface Rule503020 {
  baseCents: number
  needsCents: number
  wantsCents: number
  savingsCents: number
  needsPct: number
  wantsPct: number
  savingsPct: number
}

export interface MonthlyBudgetReport {
  items: BudgetItemProgress[]
  totalLimitCents: number
  totalSpentCents: number
  totalPercentage: number
  warningCount: number
  exceededCount: number
  rule503020: Rule503020
}

/**
 * Calcula el avance de presupuestos por categoría para un mes ("YYYY-MM") y moneda,
 * junto con la distribución 50/30/20 (necesidades / deseos / ahorro).
 */
export function calculateBudgetReport(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  currency: Currency = 'ARS',
): MonthlyBudgetReport {
  const catMap = new Map(categories.map((c) => [c.id, c]))
  const spentByCat = new Map<string, number>()

  let monthIncome = 0
  let needsCents = 0
  let wantsCents = 0
  let savingsExpenseCents = 0

  for (const tx of transactions) {
    if (!tx.occurred_on.startsWith(monthKey) || tx.currency !== currency) continue
    if (tx.type === 'income') {
      monthIncome += tx.amount_cents
    } else if (tx.type === 'expense') {
      if (tx.category_id) {
        spentByCat.set(tx.category_id, (spentByCat.get(tx.category_id) ?? 0) + tx.amount_cents)
        const grp = catMap.get(tx.category_id)?.budget_group
        if (grp === 'needs') needsCents += tx.amount_cents
        else if (grp === 'savings') savingsExpenseCents += tx.amount_cents
        else wantsCents += tx.amount_cents
      } else {
        wantsCents += tx.amount_cents
      }
    }
  }

  const items: BudgetItemProgress[] = budgets
    .filter((b) => b.currency === currency && catMap.has(b.category_id))
    .map((budget) => {
      const category = catMap.get(budget.category_id)!
      const spentCents = spentByCat.get(budget.category_id) ?? 0
      const limitCents = budget.amount_cents
      const percentage = limitCents > 0 ? Math.round((spentCents / limitCents) * 100) : 0
      const level: BudgetAlertLevel = percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'ok'
      return {
        budget,
        category,
        spentCents,
        limitCents,
        remainingCents: limitCents - spentCents,
        percentage,
        level,
      }
    })
    .sort((a, b) => b.percentage - a.percentage || b.spentCents - a.spentCents)

  const totalLimitCents = items.reduce((acc, i) => acc + i.limitCents, 0)
  const totalSpentCents = items.reduce((acc, i) => acc + i.spentCents, 0)
  const totalPercentage = totalLimitCents > 0 ? Math.round((totalSpentCents / totalLimitCents) * 100) : 0
  const warningCount = items.filter((i) => i.level === 'warning').length
  const exceededCount = items.filter((i) => i.level === 'exceeded').length

  // Ahorro = lo que sobró de los ingresos del mes + categorías marcadas como ahorro
  const totalExpenses = needsCents + wantsCents + savingsExpenseCents
  const savingsCents = Math.max(0, monthIncome - (needsCents + wantsCents)) + savingsExpenseCents
  const baseCents = monthIncome > 0 ? monthIncome : totalExpenses

  const rule503020: Rule503020 = {
    baseCents,
    needsCents,
    wantsCents,
    savingsCents,
    needsPct: baseCents > 0 ? Math.round((needsCents / baseCents) * 100) : 0,
    wantsPct: baseCents > 0 ? Math.round((wantsCents / baseCents) * 100) : 0,
    savingsPct: baseCents > 0 ? Math.round((savingsCents / baseCents) * 100) : 0,
  }

  return { items, totalLimitCents, totalSpentCents, totalPercentage, warningCount, exceededCount, rule503020 }
}

// =========================================================================
// División de gastos en pareja y "¿Quién debe a quién?"
// =========================================================================

export interface MemberBalance {
  member: HouseholdMember
  /** Total desembolsado de su bolsillo en gastos compartidos + personales */
  paidCents: number
  /** Cuánto le correspondía pagar según las reglas de división */
  shareCents: number
  /** Pagos de compensación (saldar) que envió */
  settledOutCents: number
  /** Pagos de compensación (saldar) que recibió */
  settledInCents: number
  /** Saldo neto: >0 le deben plata; <0 debe plata */
  netCents: number
  /** Porcentaje proporcional según ingresos de referencia */
  incomeSharePct: number
}

export interface DebtTransfer {
  fromUserId: string
  toUserId: string
  amountCents: number
}

export interface CoupleBalanceReport {
  members: MemberBalance[]
  transfers: DebtTransfer[]
  sharedExpenseTotalCents: number
  personalExpenseTotalCents: number
}

/**
 * Calcula cuánto pagó cada integrante, cuánto le correspondía (50/50, proporcional a ingresos,
 * personal o personalizado), aplica los "Saldar" del mes y devuelve las transferencias para quedar en 0.
 */
export function calculateCoupleBalance(
  members: HouseholdMember[],
  transactions: Transaction[],
  settlements: Settlement[],
  monthKey: string,
  currency: Currency = 'ARS',
): CoupleBalanceReport {
  if (members.length === 0) {
    return { members: [], transfers: [], sharedExpenseTotalCents: 0, personalExpenseTotalCents: 0 }
  }

  const paidMap = new Map<string, number>()
  const shareMap = new Map<string, number>()
  const settledOutMap = new Map<string, number>()
  const settledInMap = new Map<string, number>()
  const memberIds = members.map((m) => m.user_id)

  for (const id of memberIds) {
    paidMap.set(id, 0)
    shareMap.set(id, 0)
    settledOutMap.set(id, 0)
    settledInMap.set(id, 0)
  }

  const totalIncome = members.reduce((acc, m) => acc + m.monthly_income_cents, 0)
  const proportionalWeights =
    totalIncome > 0 ? members.map((m) => m.monthly_income_cents) : members.map(() => 1)
  const equalWeights = members.map(() => 1)

  let sharedExpenseTotalCents = 0
  let personalExpenseTotalCents = 0

  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.occurred_on.startsWith(monthKey) || tx.currency !== currency) continue
    if (!paidMap.has(tx.paid_by)) continue

    paidMap.set(tx.paid_by, (paidMap.get(tx.paid_by) ?? 0) + tx.amount_cents)

    if (tx.split_mode === 'personal') {
      personalExpenseTotalCents += tx.amount_cents
      shareMap.set(tx.paid_by, (shareMap.get(tx.paid_by) ?? 0) + tx.amount_cents)
    } else if (tx.split_mode === 'custom' && tx.split_custom) {
      sharedExpenseTotalCents += tx.amount_cents
      for (const id of memberIds) {
        const part = tx.split_custom[id] ?? 0
        shareMap.set(id, (shareMap.get(id) ?? 0) + part)
      }
    } else {
      sharedExpenseTotalCents += tx.amount_cents
      const weights = tx.split_mode === 'proportional' ? proportionalWeights : equalWeights
      const parts = splitByWeights(tx.amount_cents, weights)
      memberIds.forEach((id, idx) => {
        shareMap.set(id, (shareMap.get(id) ?? 0) + parts[idx]!)
      })
    }
  }

  for (const s of settlements) {
    if (s.period !== monthKey || s.currency !== currency) continue
    if (settledOutMap.has(s.from_user_id)) {
      settledOutMap.set(s.from_user_id, (settledOutMap.get(s.from_user_id) ?? 0) + s.amount_cents)
    }
    if (settledInMap.has(s.to_user_id)) {
      settledInMap.set(s.to_user_id, (settledInMap.get(s.to_user_id) ?? 0) + s.amount_cents)
    }
  }

  const memberBalances: MemberBalance[] = members.map((m) => {
    const paidCents = paidMap.get(m.user_id) ?? 0
    const shareCents = shareMap.get(m.user_id) ?? 0
    const settledOutCents = settledOutMap.get(m.user_id) ?? 0
    const settledInCents = settledInMap.get(m.user_id) ?? 0
    const netCents = paidCents - shareCents + settledOutCents - settledInCents
    const incomeSharePct =
      totalIncome > 0
        ? Math.round((m.monthly_income_cents / totalIncome) * 100)
        : Math.round(100 / members.length)

    return {
      member: m,
      paidCents,
      shareCents,
      settledOutCents,
      settledInCents,
      netCents,
      incomeSharePct,
    }
  })

  // Calcular transferencias mínimas (deudores → acreedores)
  const debtors = memberBalances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ userId: b.member.user_id, owe: -b.netCents }))
    .sort((a, b) => b.owe - a.owe)

  const creditors = memberBalances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ userId: b.member.user_id, due: b.netCents }))
    .sort((a, b) => b.due - a.due)

  const transfers: DebtTransfer[] = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i]!
    const c = creditors[j]!
    const amount = Math.min(d.owe, c.due)
    if (amount > 0) {
      transfers.push({ fromUserId: d.userId, toUserId: c.userId, amountCents: amount })
    }
    d.owe -= amount
    c.due -= amount
    if (d.owe === 0) i++
    if (c.due === 0) j++
  }

  return {
    members: memberBalances,
    transfers,
    sharedExpenseTotalCents,
    personalExpenseTotalCents,
  }
}
