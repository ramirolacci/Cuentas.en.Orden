import { describe, expect, it } from 'vitest'
import {
  buildInstallmentPlan,
  calculateCardStatements,
  getDueDateForMonth,
  getMonthlyRecurringStatus,
} from './phase2'
import { sumCents } from './money'
import type { Account, RecurringRule, Transaction } from './types'

describe('getDueDateForMonth', () => {
  it('ajusta el día 31 al último día de febrero y abril', () => {
    expect(getDueDateForMonth(31, '2026-02')).toBe('2026-02-28')
    expect(getDueDateForMonth(31, '2024-02')).toBe('2024-02-29')
    expect(getDueDateForMonth(31, '2026-04')).toBe('2026-04-30')
    expect(getDueDateForMonth(5, '2026-12')).toBe('2026-12-05')
  })
})

describe('getMonthlyRecurringStatus', () => {
  const ruleRent: RecurringRule = {
    id: 'r-1',
    household_id: 'h-1',
    name: 'Alquiler',
    type: 'expense',
    amount_cents: 45000000,
    currency: 'ARS',
    account_id: 'acc-1',
    category_id: 'cat-1',
    day_of_month: 5,
    paid_by: 'u-1',
    split_mode: 'equal',
    note: null,
    active: true,
    created_at: '2026-01-01T00:00:00Z',
  }

  const ruleInternet: RecurringRule = {
    ...ruleRent,
    id: 'r-2',
    name: 'Internet',
    amount_cents: 3000000,
    day_of_month: 15,
  }

  const ruleNetflix: RecurringRule = {
    ...ruleRent,
    id: 'r-3',
    name: 'Netflix',
    amount_cents: 1500000,
    day_of_month: 25,
  }

  it('clasifica pagado, vencido, próximo a vencer y pendiente', () => {
    const paidTx: Transaction = {
      id: 'tx-1',
      household_id: 'h-1',
      type: 'expense',
      amount_cents: 45000000,
      currency: 'ARS',
      occurred_on: '2026-12-04',
      account_id: 'acc-1',
      to_account_id: null,
      to_amount_cents: null,
      category_id: 'cat-1',
      note: 'Alquiler',
      paid_by: 'u-1',
      split_mode: 'equal',
      split_custom: null,
      recurring_rule_id: 'r-1',
      recurring_period: '2026-12',
      created_by: 'u-1',
      created_at: '2026-12-04T10:00:00Z',
    }

    const res = getMonthlyRecurringStatus([ruleRent, ruleInternet, ruleNetflix], [paidTx], '2026-12', '2026-12-12')
    expect(res.items[0]?.status).toBe('paid')
    expect(res.items[1]?.status).toBe('due_soon') // vence el 15, faltan 3 días
    expect(res.items[2]?.status).toBe('upcoming') // vence el 25, faltan 13 días
    expect(res.paidExpenseCents).toBe(45000000)
    expect(res.pendingExpenseCents).toBe(4500000)
    expect(res.pendingCount).toBe(2)

    const overdueRes = getMonthlyRecurringStatus([ruleInternet], [], '2026-12', '2026-12-20')
    expect(overdueRes.items[0]?.status).toBe('overdue')
  })
})

describe('buildInstallmentPlan', () => {
  it('divide en cuotas exactas sin perder centavos y avanza los meses', () => {
    const plan = buildInstallmentPlan(1000000, 3, '2026-12-10')
    expect(plan).toHaveLength(3)
    expect(sumCents(plan.map((p) => p.amountCents))).toBe(1000000)
    expect(plan.map((p) => p.occurredOn)).toEqual(['2026-12-10', '2027-01-10', '2027-02-10'])
    expect(plan[0]?.amountCents).toBe(333334)
    expect(plan[1]?.amountCents).toBe(333333)
    expect(plan[2]?.amountCents).toBe(333333)
  })
})

describe('calculateCardStatements', () => {
  const card: Account = {
    id: 'card-1',
    household_id: 'h-1',
    name: 'Visa Galicia',
    type: 'credit_card',
    currency: 'ARS',
    owner_id: null,
    initial_balance_cents: 0,
    color: '#2563eb',
    icon: 'wallet',
    closing_day: 25,
    due_day: 5,
    archived: false,
    sort_order: 1,
  }

  const mkTx = (id: string, occurred_on: string, amount_cents: number): Transaction => ({
    id,
    household_id: 'h-1',
    type: 'expense',
    amount_cents,
    currency: 'ARS',
    occurred_on,
    account_id: 'card-1',
    to_account_id: null,
    to_amount_cents: null,
    category_id: null,
    note: null,
    paid_by: 'u-1',
    split_mode: 'equal',
    split_custom: null,
    created_by: 'u-1',
    created_at: `${occurred_on}T12:00:00Z`,
  })

  it('asigna compras al resumen correcto según día de cierre y proyecta meses futuros', () => {
    const txs = [
      mkTx('1', '2026-12-10', 100000), // entra en cierre 25/12 (vence 05/01)
      mkTx('2', '2026-12-27', 200000), // después del cierre 25/12 → entra en cierre 25/01 (vence 05/02)
      mkTx('3', '2027-01-10', 100000), // cuota 2 → cierre 25/01
    ]

    const statements = calculateCardStatements(card, txs, '2026-12-15', 2)
    expect(statements).toHaveLength(3)
    expect(statements[0]?.closingDate).toBe('2026-12-25')
    expect(statements[0]?.dueDate).toBe('2027-01-05')
    expect(statements[0]?.totalCents).toBe(100000)

    expect(statements[1]?.closingDate).toBe('2027-01-25')
    expect(statements[1]?.dueDate).toBe('2027-02-05')
    expect(statements[1]?.totalCents).toBe(300000)
  })
})
