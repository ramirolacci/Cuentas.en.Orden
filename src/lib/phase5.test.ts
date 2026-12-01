import { describe, expect, it } from 'vitest'
import { buildMonthlyTrend, buildTransactionsCsv, generateInsights } from './phase5'
import type { Account, Category, HouseholdMember, Transaction } from './types'

const catSalidas: Category = {
  id: 'cat-1',
  household_id: 'h-1',
  parent_id: null,
  name: 'Salidas',
  kind: 'expense',
  icon: 'food',
  color: '#ea580c',
  budget_group: 'wants',
  archived: false,
  sort_order: 1,
}

const acc: Account = {
  id: 'acc-1',
  household_id: 'h-1',
  name: 'Banco',
  type: 'bank',
  currency: 'ARS',
  owner_id: null,
  initial_balance_cents: 0,
  color: '#2563eb',
  icon: 'wallet',
  closing_day: null,
  due_day: null,
  archived: false,
  sort_order: 1,
}

const member: HouseholdMember = {
  household_id: 'h-1',
  user_id: 'u-1',
  role: 'owner',
  monthly_income_cents: 0,
  joined_at: '',
  profile: { id: 'u-1', display_name: 'Ramiro', avatar_color: '#0f766e' },
}

const mkTx = (over: Partial<Transaction>): Transaction => ({
  id: 'tx-1',
  household_id: 'h-1',
  type: 'expense',
  amount_cents: 100000,
  currency: 'ARS',
  occurred_on: '2026-12-05',
  account_id: 'acc-1',
  to_account_id: null,
  to_amount_cents: null,
  category_id: 'cat-1',
  note: 'Cena',
  paid_by: 'u-1',
  split_mode: 'equal',
  split_custom: null,
  created_by: 'u-1',
  created_at: '2026-12-05T12:00:00Z',
  ...over,
})

describe('buildMonthlyTrend', () => {
  it('agrupa ingresos, gastos y ahorro por mes ignorando transferencias', () => {
    const txs = [
      mkTx({ id: '1', type: 'income', amount_cents: 1000000, occurred_on: '2026-12-01', category_id: null }),
      mkTx({ id: '2', type: 'expense', amount_cents: 400000, occurred_on: '2026-12-10' }),
      mkTx({ id: '3', type: 'transfer', amount_cents: 200000, occurred_on: '2026-12-11', category_id: null }),
    ]
    const trend = buildMonthlyTrend(txs, new Date(2026, 11, 1), 3, 'ARS')
    expect(trend).toHaveLength(3)
    const dec = trend[2]!
    expect(dec.monthKey).toBe('2026-12')
    expect(dec.incomeCents).toBe(1000000)
    expect(dec.expenseCents).toBe(400000)
    expect(dec.savingsCents).toBe(600000)
    expect(dec.savingsRatePct).toBe(60)
  })
})

describe('generateInsights', () => {
  it('detecta tasa de ahorro, aumento mes a mes y salto de categoría', () => {
    const txs = [
      mkTx({ id: '1', type: 'income', amount_cents: 1000000, occurred_on: '2026-12-01', category_id: null }),
      mkTx({ id: '2', type: 'expense', amount_cents: 300000, occurred_on: '2026-12-05' }),
      mkTx({ id: '3', type: 'expense', amount_cents: 150000, occurred_on: '2026-11-05' }),
    ]
    const insights = generateInsights(txs, [catSalidas], '2026-12', 'ARS')
    expect(insights.some((i) => i.id === 'savings-great')).toBe(true)
    expect(insights.some((i) => i.id === 'mom-up')).toBe(true)
    expect(insights.some((i) => i.id === 'cat-jump')).toBe(true)
  })
})

describe('buildTransactionsCsv', () => {
  it('genera CSV con BOM UTF-8 y formato numérico argentino', () => {
    const csv = buildTransactionsCsv([mkTx({ amount_cents: 123450, installment_number: 2, installment_total: 6 })], [catSalidas], [acc], [member])
    expect(csv.startsWith('\uFEFFFecha;Tipo;')).toBe(true)
    expect(csv).toContain('-1234,50')
    expect(csv).toContain('2/6')
    expect(csv).toContain('Ramiro')
  })
})
