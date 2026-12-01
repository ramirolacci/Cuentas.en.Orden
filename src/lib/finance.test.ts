import { describe, expect, it } from 'vitest'
import {
  calculateAccountBalance,
  calculateMonthlySummary,
  filterTransactions,
  getInitials,
  groupTransactionsByDate,
} from './finance'
import type { Account, Category, Transaction } from './types'

const accCash: Account = {
  id: 'acc-1',
  household_id: 'h-1',
  name: 'Efectivo',
  type: 'cash',
  currency: 'ARS',
  owner_id: null,
  initial_balance_cents: 100000, // $1.000
  color: '#0f766e',
  icon: 'wallet',
  closing_day: null,
  due_day: null,
  archived: false,
  sort_order: 1,
}

const accBank: Account = {
  ...accCash,
  id: 'acc-2',
  name: 'Banco',
  type: 'bank',
  initial_balance_cents: 500000, // $5.000
}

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

const catFood: Category = {
  ...catSuper,
  id: 'cat-2',
  name: 'Salidas',
  icon: 'food',
  color: '#ea580c',
  budget_group: 'wants',
}

const baseTx = (over: Partial<Transaction>): Transaction => ({
  id: 'tx-1',
  household_id: 'h-1',
  type: 'expense',
  amount_cents: 10000,
  currency: 'ARS',
  occurred_on: '2026-12-01',
  account_id: 'acc-1',
  to_account_id: null,
  to_amount_cents: null,
  category_id: 'cat-1',
  note: null,
  paid_by: 'u-1',
  split_mode: 'equal',
  split_custom: null,
  created_by: 'u-1',
  created_at: '2026-12-01T12:00:00Z',
  ...over,
})

describe('calculateAccountBalance', () => {
  it('suma ingresos, resta gastos y maneja transferencias entre cuentas', () => {
    const txs: Transaction[] = [
      baseTx({ id: '1', type: 'income', amount_cents: 250000, account_id: 'acc-2' }),
      baseTx({ id: '2', type: 'expense', amount_cents: 45000, account_id: 'acc-1' }),
      baseTx({
        id: '3',
        type: 'transfer',
        amount_cents: 150000,
        account_id: 'acc-2',
        to_account_id: 'acc-1',
        category_id: null,
      }),
    ]
    // Efectivo: 100k - 45k + 150k = 205k
    expect(calculateAccountBalance(accCash, txs)).toBe(205000)
    // Banco: 500k + 250k - 150k = 600k
    expect(calculateAccountBalance(accBank, txs)).toBe(600000)
  })
})

describe('calculateMonthlySummary', () => {
  it('calcula ingresos, gastos, neto y desglose por categoría ignorando transferencias y otros meses', () => {
    const txs: Transaction[] = [
      baseTx({ id: '1', type: 'income', amount_cents: 1000000, occurred_on: '2026-12-01' }),
      baseTx({ id: '2', type: 'expense', amount_cents: 300000, category_id: 'cat-1', occurred_on: '2026-12-02' }),
      baseTx({ id: '3', type: 'expense', amount_cents: 100000, category_id: 'cat-2', occurred_on: '2026-12-03' }),
      baseTx({ id: '4', type: 'transfer', amount_cents: 200000, account_id: 'acc-2', to_account_id: 'acc-1', category_id: null, occurred_on: '2026-12-04' }),
      baseTx({ id: '5', type: 'expense', amount_cents: 500000, category_id: 'cat-1', occurred_on: '2026-11-20' }),
    ]

    const summary = calculateMonthlySummary(txs, [catSuper, catFood], '2026-12', 'ARS')
    expect(summary.incomeCents).toBe(1000000)
    expect(summary.expenseCents).toBe(400000)
    expect(summary.netCents).toBe(600000)
    expect(summary.byCategory).toHaveLength(2)
    expect(summary.byCategory[0]?.name).toBe('Supermercado')
    expect(summary.byCategory[0]?.percentage).toBe(75)
    expect(summary.byCategory[1]?.percentage).toBe(25)
  })
})

describe('filterTransactions', () => {
  it('filtra por texto en nota o categoría y por tipo', () => {
    const txs: Transaction[] = [
      baseTx({ id: '1', note: 'Coto semanal', category_id: 'cat-1', type: 'expense' }),
      baseTx({ id: '2', note: 'Sueldo diciembre', category_id: null, type: 'income' }),
    ]
    expect(filterTransactions(txs, { search: 'coto' }, [catSuper], [accCash])).toHaveLength(1)
    expect(filterTransactions(txs, { search: 'super' }, [catSuper], [accCash])).toHaveLength(1)
    expect(filterTransactions(txs, { type: 'income' }, [catSuper], [accCash])).toHaveLength(1)
  })
})

describe('groupTransactionsByDate & getInitials', () => {
  it('agrupa por fecha descendente', () => {
    const groups = groupTransactionsByDate([
      baseTx({ id: '1', occurred_on: '2026-11-10' }),
      baseTx({ id: '2', occurred_on: '2026-11-12' }),
      baseTx({ id: '3', occurred_on: '2026-11-10' }),
    ])
    expect(groups.map((g) => g.date)).toEqual(['2026-11-12', '2026-11-10'])
    expect(groups[1]?.items).toHaveLength(2)
  })

  it('obtiene iniciales correctamente', () => {
    expect(getInitials('Ramiro Lacci')).toBe('RL')
    expect(getInitials('Sofía')).toBe('SO')
    expect(getInitials('')).toBe('?')
  })
})
