import type { Currency } from './money'
import type { BudgetGroup, CategoryKind } from './categories'

export type MemberRole = 'owner' | 'member'
export type AccountType = 'cash' | 'bank' | 'wallet' | 'credit_card' | 'savings' | 'investment'
export type TransactionType = 'expense' | 'income' | 'transfer'
export type SplitMode = 'equal' | 'proportional' | 'custom' | 'personal'

export interface Profile {
  id: string
  display_name: string
  avatar_color: string
  avatar_url?: string | null
  email?: string
}

export interface Household {
  id: string
  name: string
  default_currency: Currency
  default_split_mode: SplitMode
  created_by: string
  created_at: string
}

export interface HouseholdMember {
  household_id: string
  user_id: string
  role: MemberRole
  monthly_income_cents: number
  joined_at: string
  profile: Profile
}

export interface HouseholdInvite {
  code: string
  household_id: string
  created_by: string
  expires_at: string
  used_by: string | null
  used_at: string | null
}

export interface Account {
  id: string
  household_id: string
  name: string
  type: AccountType
  currency: Currency
  owner_id: string | null
  initial_balance_cents: number
  color: string
  icon: string
  closing_day: number | null
  due_day: number | null
  archived: boolean
  sort_order: number
}

export interface Category {
  id: string
  household_id: string
  parent_id: string | null
  name: string
  kind: CategoryKind
  icon: string
  color: string
  budget_group: BudgetGroup | null
  archived: boolean
  sort_order: number
}

export interface Transaction {
  id: string
  household_id: string
  type: TransactionType
  amount_cents: number
  currency: Currency
  /** Formato YYYY-MM-DD */
  occurred_on: string
  account_id: string
  to_account_id: string | null
  to_amount_cents: number | null
  category_id: string | null
  note: string | null
  paid_by: string
  split_mode: SplitMode
  split_custom: Record<string, number> | null
  recurring_rule_id?: string | null
  recurring_period?: string | null
  installment_group_id?: string | null
  installment_number?: number | null
  installment_total?: number | null
  created_by: string
  created_at: string
}

export interface TransactionInput {
  id?: string
  type: TransactionType
  amount_cents: number
  currency: Currency
  occurred_on: string
  account_id: string
  to_account_id?: string | null
  to_amount_cents?: number | null
  category_id?: string | null
  note?: string | null
  paid_by: string
  split_mode: SplitMode
  split_custom?: Record<string, number> | null
  recurring_rule_id?: string | null
  recurring_period?: string | null
  installment_group_id?: string | null
  installment_number?: number | null
  installment_total?: number | null
}

export interface RecurringRule {
  id: string
  household_id: string
  name: string
  type: 'expense' | 'income'
  amount_cents: number
  currency: Currency
  account_id: string
  category_id: string | null
  day_of_month: number
  paid_by: string
  split_mode: SplitMode
  note: string | null
  active: boolean
  created_at: string
}

export interface RecurringRuleInput {
  id?: string
  name: string
  type: 'expense' | 'income'
  amount_cents: number
  currency: Currency
  account_id: string
  category_id?: string | null
  day_of_month: number
  paid_by: string
  split_mode: SplitMode
  note?: string | null
}

export interface Budget {
  id: string
  household_id: string
  category_id: string
  amount_cents: number
  currency: Currency
  created_at: string
}

export interface BudgetInput {
  id?: string
  category_id: string
  amount_cents: number
  currency: Currency
}

export interface Settlement {
  id: string
  household_id: string
  from_user_id: string
  to_user_id: string
  amount_cents: number
  currency: Currency
  /** Mes al que corresponde la compensación ("YYYY-MM") */
  period: string
  settled_on: string
  note: string | null
  created_by: string
  created_at: string
}

export interface SettlementInput {
  from_user_id: string
  to_user_id: string
  amount_cents: number
  currency: Currency
  period: string
  settled_on: string
  note?: string | null
}

export interface SavingsGoal {
  id: string
  household_id: string
  name: string
  target_cents: number
  current_cents: number
  currency: Currency
  target_date: string | null
  icon: string
  color: string
  archived: boolean
  created_at: string
}

export interface SavingsGoalInput {
  id?: string
  name: string
  target_cents: number
  current_cents: number
  currency: Currency
  target_date?: string | null
  icon: string
  color: string
}

export interface AccountInput {
  id?: string
  name: string
  type: AccountType
  currency: Currency
  owner_id?: string | null
  initial_balance_cents: number
  color: string
  icon: string
  closing_day?: number | null
  due_day?: number | null
}

export interface CategoryInput {
  id?: string
  name: string
  kind: CategoryKind
  icon: string
  color: string
  budget_group?: BudgetGroup | null
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Efectivo',
  bank: 'Banco',
  wallet: 'Billetera virtual',
  credit_card: 'Tarjeta de crédito',
  savings: 'Ahorro',
  investment: 'Inversión',
}

export const SPLIT_MODE_LABELS: Record<SplitMode, string> = {
  equal: '50 / 50',
  proportional: 'Proporcional',
  personal: 'Personal',
  custom: 'Personalizado',
}
