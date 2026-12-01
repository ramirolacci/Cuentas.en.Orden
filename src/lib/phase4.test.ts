import { describe, expect, it } from 'vitest'
import { calculateGoalProgress, calculateNetWorth, convertCents } from './phase4'
import type { Account, SavingsGoal } from './types'

describe('convertCents', () => {
  it('convierte entre ARS y USD en centavos enteros', () => {
    // US$ 100 a 1200 ARS/USD = $ 120.000
    expect(convertCents(10000, 'USD', 'ARS', 1200)).toBe(12000000)
    // $ 120.000 a 1200 ARS/USD = US$ 100
    expect(convertCents(12000000, 'ARS', 'USD', 1200)).toBe(10000)
    expect(convertCents(5000, 'ARS', 'ARS', 1200)).toBe(5000)
  })
})

describe('calculateNetWorth', () => {
  const mkAcc = (id: string, currency: 'ARS' | 'USD', initial_balance_cents: number): Account => ({
    id,
    household_id: 'h-1',
    name: id,
    type: 'savings',
    currency,
    owner_id: null,
    initial_balance_cents,
    color: '#0f766e',
    icon: 'wallet',
    closing_day: null,
    due_day: null,
    archived: false,
    sort_order: 1,
  })

  it('consolida cuentas en ARS y USD correctamente', () => {
    const accounts = [mkAcc('ars', 'ARS', 120000000), mkAcc('usd', 'USD', 50000)] // $1.200.000 + US$ 500
    const nw = calculateNetWorth(accounts, [], 1200)
    expect(nw.arsCents).toBe(120000000)
    expect(nw.usdCents).toBe(50000)
    expect(nw.totalInArsCents).toBe(180000000) // $1.2M + $600k
    expect(nw.totalInUsdCents).toBe(150000) // US$1.000 + US$500
  })
})

describe('calculateGoalProgress', () => {
  const goal: SavingsGoal = {
    id: 'g-1',
    household_id: 'h-1',
    name: 'Vacaciones',
    target_cents: 200000, // US$ 2.000
    current_cents: 80000, // US$ 800
    currency: 'USD',
    target_date: '2027-06-01', // 6 meses desde 2026-12-01
    icon: 'plane',
    color: '#0891b2',
    archived: false,
    created_at: '',
  }

  it('calcula porcentaje, restante y aporte mensual sugerido', () => {
    const p = calculateGoalProgress(goal, '2026-12-01')
    expect(p.percentage).toBe(40)
    expect(p.remainingCents).toBe(120000)
    expect(p.monthsLeft).toBe(6)
    expect(p.suggestedMonthlyCents).toBe(20000) // US$ 200/mes
    expect(p.isCompleted).toBe(false)
  })
})
