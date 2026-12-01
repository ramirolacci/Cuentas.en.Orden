import { describe, expect, it } from 'vitest'
import { calculateBudgetReport, calculateCoupleBalance } from './phase3'
import type { Budget, Category, HouseholdMember, Settlement, Transaction } from './types'

const catSuper: Category = {
  id: 'cat-1',
  household_id: 'h-1',
  parent_id: null,
  name: 'Supermercado',
  kind: 'expense',
  icon: 'cart',
  color: '#16a34a',
  budget_group: 'needs',
  archived: false,
  sort_order: 1,
}

const catSalidas: Category = {
  ...catSuper,
  id: 'cat-2',
  name: 'Salidas',
  budget_group: 'wants',
}

const memberA: HouseholdMember = {
  household_id: 'h-1',
  user_id: 'u-a',
  role: 'owner',
  monthly_income_cents: 60000000, // 60%
  joined_at: '2026-01-01T00:00:00Z',
  profile: { id: 'u-a', display_name: 'Ramiro', avatar_color: '#0f766e' },
}

const memberB: HouseholdMember = {
  household_id: 'h-1',
  user_id: 'u-b',
  role: 'member',
  monthly_income_cents: 40000000, // 40%
  joined_at: '2026-01-01T00:00:00Z',
  profile: { id: 'u-b', display_name: 'Pareja', avatar_color: '#ea580c' },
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
  note: null,
  paid_by: 'u-a',
  split_mode: 'equal',
  split_custom: null,
  created_by: 'u-a',
  created_at: '2026-12-05T12:00:00Z',
  ...over,
})

describe('calculateBudgetReport', () => {
  it('calcula progreso, alertas al 80% y 100% y regla 50/30/20', () => {
    const budgets: Budget[] = [
      { id: 'b-1', household_id: 'h-1', category_id: 'cat-1', amount_cents: 1000000, currency: 'ARS', created_at: '' },
      { id: 'b-2', household_id: 'h-1', category_id: 'cat-2', amount_cents: 500000, currency: 'ARS', created_at: '' },
    ]
    const txs: Transaction[] = [
      mkTx({ id: '1', type: 'income', amount_cents: 2000000, category_id: null }),
      mkTx({ id: '2', category_id: 'cat-1', amount_cents: 850000 }), // 85% → warning
      mkTx({ id: '3', category_id: 'cat-2', amount_cents: 600000 }), // 120% → exceeded
    ]

    const report = calculateBudgetReport(budgets, txs, [catSuper, catSalidas], '2026-12', 'ARS')
    expect(report.warningCount).toBe(1)
    expect(report.exceededCount).toBe(1)
    expect(report.items[0]?.category.id).toBe('cat-2') // ordenado por % desc
    expect(report.items[0]?.level).toBe('exceeded')
    expect(report.items[1]?.level).toBe('warning')
    expect(report.rule503020.needsPct).toBe(43) // 850k / 2M = 42.5 → 43
    expect(report.rule503020.wantsPct).toBe(30) // 600k / 2M = 30
    expect(report.rule503020.savingsPct).toBe(28) // 550k / 2M = 27.5 → 28
  })
})

describe('calculateCoupleBalance', () => {
  it('calcula división 50/50, proporcional a ingresos, personal y compensaciones (Saldar)', () => {
    const txs: Transaction[] = [
      // A paga $10.000 50/50 → share A: 5k, B: 5k
      mkTx({ id: '1', paid_by: 'u-a', amount_cents: 1000000, split_mode: 'equal' }),
      // B paga $10.000 proporcional (60/40) → share A: 6k, B: 4k
      mkTx({ id: '2', paid_by: 'u-b', amount_cents: 1000000, split_mode: 'proportional' }),
      // A paga $5.000 personal → no genera deuda
      mkTx({ id: '3', paid_by: 'u-a', amount_cents: 500000, split_mode: 'personal' }),
    ]
    // Shared: A pagó 10k, le tocaba 11k → A debe $1.000 a B
    const res1 = calculateCoupleBalance([memberA, memberB], txs, [], '2026-12', 'ARS')
    expect(res1.transfers).toEqual([{ fromUserId: 'u-a', toUserId: 'u-b', amountCents: 100000 }])

    // Si A salda $1.000 a B → quedan a mano
    const settlement: Settlement = {
      id: 's-1',
      household_id: 'h-1',
      from_user_id: 'u-a',
      to_user_id: 'u-b',
      amount_cents: 100000,
      currency: 'ARS',
      period: '2026-12',
      settled_on: '2026-12-28',
      note: null,
      created_by: 'u-a',
      created_at: '2026-12-28T12:00:00Z',
    }
    const res2 = calculateCoupleBalance([memberA, memberB], txs, [settlement], '2026-12', 'ARS')
    expect(res2.transfers).toEqual([])
  })
})
