import { differenceInCalendarMonths, parseISO } from 'date-fns'
import { calculateAccountBalance } from './finance'
import type { Currency } from './money'
import type { Account, SavingsGoal, Transaction } from './types'

/**
 * Convierte centavos entre ARS y USD según la cotización `arsPerUsd` (ej. 1200 ARS = 1 USD).
 * Devuelve siempre un entero en centavos.
 */
export function convertCents(
  cents: number,
  from: Currency,
  to: Currency,
  arsPerUsd: number,
): number {
  if (from === to) return cents
  if (arsPerUsd <= 0) throw new Error('Cotización inválida')
  if (from === 'USD' && to === 'ARS') return Math.round(cents * arsPerUsd)
  return Math.round(cents / arsPerUsd)
}

export interface NetWorthSummary {
  arsCents: number
  usdCents: number
  totalInArsCents: number
  totalInUsdCents: number
}

/**
 * Calcula el patrimonio total sumando los saldos reales de todas las cuentas activas
 * en ARS y USD, y convirtiendo el total consolidado a ambas monedas.
 */
export function calculateNetWorth(
  accounts: Account[],
  transactions: Transaction[],
  arsPerUsd: number,
): NetWorthSummary {
  let arsCents = 0
  let usdCents = 0

  for (const acc of accounts) {
    if (acc.archived) continue
    const bal = calculateAccountBalance(acc, transactions)
    if (acc.currency === 'ARS') arsCents += bal
    else usdCents += bal
  }

  const totalInArsCents = arsCents + convertCents(usdCents, 'USD', 'ARS', arsPerUsd)
  const totalInUsdCents = usdCents + convertCents(arsCents, 'ARS', 'USD', arsPerUsd)

  return { arsCents, usdCents, totalInArsCents, totalInUsdCents }
}

export interface GoalProgress {
  goal: SavingsGoal
  percentage: number
  remainingCents: number
  isCompleted: boolean
  monthsLeft: number | null
  suggestedMonthlyCents: number | null
}

/**
 * Calcula el porcentaje cumplido, lo que falta y el ahorro mensual sugerido
 * para una meta de ahorro.
 */
export function calculateGoalProgress(goal: SavingsGoal, todayIso: string): GoalProgress {
  const remainingCents = Math.max(0, goal.target_cents - goal.current_cents)
  const percentage = goal.target_cents > 0 ? Math.min(100, Math.round((goal.current_cents / goal.target_cents) * 100)) : 0
  const isCompleted = goal.current_cents >= goal.target_cents

  let monthsLeft: number | null = null
  let suggestedMonthlyCents: number | null = null

  if (goal.target_date && !isCompleted) {
    const diff = differenceInCalendarMonths(parseISO(goal.target_date), parseISO(todayIso))
    monthsLeft = Math.max(1, diff)
    suggestedMonthlyCents = Math.ceil(remainingCents / monthsLeft)
  }

  return { goal, percentage, remainingCents, isCompleted, monthsLeft, suggestedMonthlyCents }
}
