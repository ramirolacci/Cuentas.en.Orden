import { DEFAULT_CATEGORIES } from './categories'
import { isSupabaseConfigured, supabase } from './supabase'
import type {
  Account,
  AccountInput,
  Budget,
  BudgetInput,
  Category,
  CategoryInput,
  Household,
  HouseholdInvite,
  HouseholdMember,
  RecurringRule,
  RecurringRuleInput,
  SavingsGoal,
  SavingsGoalInput,
  Settlement,
  SettlementInput,
  SplitMode,
  Transaction,
  TransactionInput,
} from './types'

const STORAGE_KEY = 'cuentas_en_orden_local_v1'

interface LocalStore {
  household: Household | null
  members: HouseholdMember[]
  invites: HouseholdInvite[]
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  recurring_rules?: RecurringRule[]
  budgets?: Budget[]
  settlements?: Settlement[]
  savings_goals?: SavingsGoal[]
}

function uid() {
  return crypto.randomUUID()
}

function createInitialLocalStore(userId: string, name = 'Nuestro hogar'): LocalStore {
  const hid = uid()
  const now = new Date().toISOString()

  const household: Household = {
    id: hid,
    name,
    default_currency: 'ARS',
    default_split_mode: 'equal',
    created_by: userId,
    created_at: now,
  }

  const members: HouseholdMember[] = [
    {
      household_id: hid,
      user_id: userId,
      role: 'owner',
      monthly_income_cents: 0,
      joined_at: now,
      profile: { id: userId, display_name: 'Vos', avatar_color: '#0f766e' },
    },
    {
      household_id: hid,
      user_id: 'local-partner-2',
      role: 'member',
      monthly_income_cents: 0,
      joined_at: now,
      profile: { id: 'local-partner-2', display_name: 'Pareja', avatar_color: '#ea580c' },
    },
  ]

  const accounts: Account[] = [
    {
      id: uid(),
      household_id: hid,
      name: 'Efectivo',
      type: 'cash',
      currency: 'ARS',
      owner_id: null,
      initial_balance_cents: 0,
      color: '#0f766e',
      icon: 'wallet',
      closing_day: null,
      due_day: null,
      archived: false,
      sort_order: 1,
    },
    {
      id: uid(),
      household_id: hid,
      name: 'Banco / Mercado Pago',
      type: 'wallet',
      currency: 'ARS',
      owner_id: null,
      initial_balance_cents: 0,
      color: '#2563eb',
      icon: 'dollar',
      closing_day: null,
      due_day: null,
      archived: false,
      sort_order: 2,
    },
  ]

  const categories: Category[] = DEFAULT_CATEGORIES.map((c, idx) => ({
    id: uid(),
    household_id: hid,
    parent_id: null,
    name: c.name,
    kind: c.kind,
    icon: c.icon,
    color: c.color,
    budget_group: c.group ?? null,
    archived: false,
    sort_order: idx + 1,
  }))

  return { household, members, invites: [], accounts, categories, transactions: [] }
}

function readLocal(userId: string): LocalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as LocalStore
  } catch {
    // Si falla el parseo, regeneramos
  }
  const initial = createInitialLocalStore(userId)
  writeLocal(initial)
  return initial
}

function writeLocal(store: LocalStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

// =========================================================================
// API unificada (Supabase si está configurado, localStorage si no)
// =========================================================================

export async function getActiveHousehold(userId: string): Promise<{
  household: Household
  members: HouseholdMember[]
} | null> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    if (!store.household) return null
    return { household: store.household, members: store.members }
  }

  const { data: membership, error: mErr } = await supabase
    .from('household_members')
    .select('household_id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (mErr) throw mErr
  if (!membership) return null

  const hid = membership.household_id as string

  const [{ data: household, error: hErr }, { data: membersRaw, error: memErr }] = await Promise.all([
    supabase.from('households').select('*').eq('id', hid).single(),
    supabase
      .from('household_members')
      .select('household_id, user_id, role, monthly_income_cents, joined_at')
      .eq('household_id', hid),
  ])

  if (hErr) throw hErr
  if (memErr) throw memErr

  const userIds = (membersRaw ?? []).map((m) => m.user_id as string)
  const { data: profiles, error: pErr } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_color, avatar_url')
    .in('id', userIds)
  if (pErr) throw pErr

  const profileMap = new Map((profiles ?? []).map((p) => [p.id as string, p]))
  const members: HouseholdMember[] = (membersRaw ?? []).map((m) => {
    const p = profileMap.get(m.user_id as string)
    return {
      household_id: m.household_id as string,
      user_id: m.user_id as string,
      role: m.role as HouseholdMember['role'],
      monthly_income_cents: Number(m.monthly_income_cents ?? 0),
      joined_at: m.joined_at as string,
      profile: {
        id: m.user_id as string,
        display_name: (p?.display_name as string) || 'Integrante',
        avatar_color: (p?.avatar_color as string) || '#1d5c63',
        avatar_url: (p?.avatar_url as string | null) ?? null,
      },
    }
  })

  return { household: household as Household, members }
}

export async function createHousehold(userId: string, name: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    const store = createInitialLocalStore(userId, name.trim() || 'Nuestro hogar')
    writeLocal(store)
    return store.household!.id
  }
  const { data, error } = await supabase.rpc('create_household', { p_name: name.trim() || 'Nuestro hogar' })
  if (error) throw error
  return data as string
}

export async function joinHousehold(code: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Para unirte al hogar de tu pareja necesitás conectar Supabase primero.')
  }
  const { data, error } = await supabase.rpc('join_household', { p_code: code.trim().toUpperCase() })
  if (error) throw new Error(error.message)
  return data as string
}

export async function updateHousehold(
  userId: string,
  householdId: string,
  patch: { name?: string; default_split_mode?: SplitMode },
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    if (store.household && store.household.id === householdId) {
      store.household = { ...store.household, ...patch }
      writeLocal(store)
    }
    return
  }
  const { error } = await supabase.from('households').update(patch).eq('id', householdId)
  if (error) throw error
}

export async function updateMemberName(userId: string, targetUserId: string, displayName: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.members = store.members.map((m) =>
      m.user_id === targetUserId ? { ...m, profile: { ...m.profile, display_name: displayName.trim() } } : m,
    )
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('profiles').update({ display_name: displayName.trim() }).eq('id', targetUserId)
  if (error) throw error
}

export async function updateProfile(
  userId: string,
  targetUserId: string,
  patch: { display_name?: string; avatar_color?: string; avatar_url?: string | null },
): Promise<void> {
  const clean: Record<string, string | null> = {}
  if (patch.display_name !== undefined) clean.display_name = patch.display_name.trim()
  if (patch.avatar_color !== undefined) clean.avatar_color = patch.avatar_color
  if (patch.avatar_url !== undefined) clean.avatar_url = patch.avatar_url

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.members = store.members.map((m) =>
      m.user_id === targetUserId ? { ...m, profile: { ...m.profile, ...clean } } : m,
    )
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('profiles').update(clean).eq('id', targetUserId)
  if (error) throw error
}

export async function updateMemberIncome(
  userId: string,
  householdId: string,
  targetUserId: string,
  monthlyIncomeCents: number,
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.members = store.members.map((m) =>
      m.user_id === targetUserId ? { ...m, monthly_income_cents: monthlyIncomeCents } : m,
    )
    writeLocal(store)
    return
  }
  const { error } = await supabase
    .from('household_members')
    .update({ monthly_income_cents: monthlyIncomeCents })
    .eq('household_id', householdId)
    .eq('user_id', targetUserId)
  if (error) throw error
}

export async function createInvite(userId: string, householdId: string): Promise<HouseholdInvite> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const code = Math.random().toString(36).slice(2, 10).toUpperCase()
    const invite: HouseholdInvite = {
      code,
      household_id: householdId,
      created_by: userId,
      expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
      used_by: null,
      used_at: null,
    }
    store.invites = [invite, ...store.invites]
    writeLocal(store)
    return invite
  }

  const { data, error } = await supabase
    .from('household_invites')
    .insert({ household_id: householdId, created_by: userId })
    .select('*')
    .single()
  if (error) throw error
  return data as HouseholdInvite
}

// ---------- Cuentas ------------------------------------------------------

export async function getAccounts(userId: string, householdId: string): Promise<Account[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal(userId).accounts.filter((a) => !a.archived)
  }
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('household_id', householdId)
    .eq('archived', false)
    .order('sort_order')
    .order('created_at')
  if (error) throw error
  return (data ?? []).map((a) => ({
    ...(a as Account),
    initial_balance_cents: Number(a.initial_balance_cents ?? 0),
  }))
}

export async function saveAccount(userId: string, householdId: string, input: AccountInput): Promise<Account> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    if (input.id) {
      let updated!: Account
      store.accounts = store.accounts.map((a) => {
        if (a.id !== input.id) return a
        updated = {
          ...a,
          ...input,
          owner_id: input.owner_id ?? null,
          closing_day: input.closing_day ?? null,
          due_day: input.due_day ?? null,
        }
        return updated
      })
      writeLocal(store)
      return updated
    }
    const created: Account = {
      id: uid(),
      household_id: householdId,
      name: input.name.trim(),
      type: input.type,
      currency: input.currency,
      owner_id: input.owner_id ?? null,
      initial_balance_cents: input.initial_balance_cents,
      color: input.color,
      icon: input.icon,
      closing_day: input.closing_day ?? null,
      due_day: input.due_day ?? null,
      archived: false,
      sort_order: store.accounts.length + 1,
    }
    store.accounts.push(created)
    writeLocal(store)
    return created
  }

  const payload = {
    household_id: householdId,
    name: input.name.trim(),
    type: input.type,
    currency: input.currency,
    owner_id: input.owner_id ?? null,
    initial_balance_cents: input.initial_balance_cents,
    color: input.color,
    icon: input.icon,
    closing_day: input.closing_day ?? null,
    due_day: input.due_day ?? null,
  }

  if (input.id) {
    const { data, error } = await supabase.from('accounts').update(payload).eq('id', input.id).select('*').single()
    if (error) throw error
    return { ...(data as Account), initial_balance_cents: Number(data.initial_balance_cents ?? 0) }
  }
  const { data, error } = await supabase.from('accounts').insert(payload).select('*').single()
  if (error) throw error
  return { ...(data as Account), initial_balance_cents: Number(data.initial_balance_cents ?? 0) }
}

export async function archiveAccount(userId: string, accountId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.accounts = store.accounts.map((a) => (a.id === accountId ? { ...a, archived: true } : a))
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('accounts').update({ archived: true }).eq('id', accountId)
  if (error) throw error
}

// ---------- Categorías ---------------------------------------------------

export async function getCategories(userId: string, householdId: string): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal(userId).categories.filter((c) => !c.archived)
  }
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('household_id', householdId)
    .eq('archived', false)
    .order('sort_order')
    .order('name')
  if (error) throw error
  return (data ?? []) as Category[]
}

export async function saveCategory(userId: string, householdId: string, input: CategoryInput): Promise<Category> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    if (input.id) {
      let updated!: Category
      store.categories = store.categories.map((c) => {
        if (c.id !== input.id) return c
        updated = { ...c, ...input, name: input.name.trim(), budget_group: input.budget_group ?? null }
        return updated
      })
      writeLocal(store)
      return updated
    }
    const created: Category = {
      id: uid(),
      household_id: householdId,
      parent_id: null,
      name: input.name.trim(),
      kind: input.kind,
      icon: input.icon,
      color: input.color,
      budget_group: input.budget_group ?? null,
      archived: false,
      sort_order: store.categories.length + 1,
    }
    store.categories.push(created)
    writeLocal(store)
    return created
  }

  const payload = {
    household_id: householdId,
    name: input.name.trim(),
    kind: input.kind,
    icon: input.icon,
    color: input.color,
    budget_group: input.budget_group ?? null,
  }
  if (input.id) {
    const { data, error } = await supabase.from('categories').update(payload).eq('id', input.id).select('*').single()
    if (error) throw error
    return data as Category
  }
  const { data, error } = await supabase.from('categories').insert(payload).select('*').single()
  if (error) throw error
  return data as Category
}

export async function archiveCategory(userId: string, categoryId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.categories = store.categories.map((c) => (c.id === categoryId ? { ...c, archived: true } : c))
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('categories').update({ archived: true }).eq('id', categoryId)
  if (error) throw error
}

// ---------- Movimientos --------------------------------------------------

export async function getTransactions(userId: string, householdId: string): Promise<Transaction[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal(userId).transactions
  }
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('household_id', householdId)
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((t) => ({
    ...(t as Transaction),
    amount_cents: Number(t.amount_cents),
    to_amount_cents: t.to_amount_cents != null ? Number(t.to_amount_cents) : null,
  }))
}

export async function saveTransaction(
  userId: string,
  householdId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const isTransfer = input.type === 'transfer'
  const cleanPayload = {
    household_id: householdId,
    type: input.type,
    amount_cents: input.amount_cents,
    currency: input.currency,
    occurred_on: input.occurred_on,
    account_id: input.account_id,
    to_account_id: isTransfer ? (input.to_account_id ?? null) : null,
    to_amount_cents: isTransfer ? (input.to_amount_cents ?? null) : null,
    category_id: isTransfer ? null : (input.category_id ?? null),
    note: input.note?.trim() ? input.note.trim() : null,
    paid_by: input.paid_by,
    split_mode: input.split_mode,
    split_custom: input.split_custom ?? null,
    recurring_rule_id: input.recurring_rule_id ?? null,
    recurring_period: input.recurring_period ?? null,
    installment_group_id: input.installment_group_id ?? null,
    installment_number: input.installment_number ?? null,
    installment_total: input.installment_total ?? null,
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    if (input.id) {
      let updated!: Transaction
      store.transactions = store.transactions.map((t) => {
        if (t.id !== input.id) return t
        updated = { ...t, ...cleanPayload }
        return updated
      })
      writeLocal(store)
      return updated
    }
    const created: Transaction = {
      id: uid(),
      ...cleanPayload,
      created_by: userId,
      created_at: new Date().toISOString(),
    }
    store.transactions = [created, ...store.transactions]
    writeLocal(store)
    return created
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('transactions')
      .update(cleanPayload)
      .eq('id', input.id)
      .select('*')
      .single()
    if (error) throw error
    return { ...(data as Transaction), amount_cents: Number(data.amount_cents) }
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({ ...cleanPayload, created_by: userId })
    .select('*')
    .single()
  if (error) throw error
  return { ...(data as Transaction), amount_cents: Number(data.amount_cents) }
}

export async function deleteTransaction(userId: string, transactionId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.transactions = store.transactions.filter((t) => t.id !== transactionId)
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('transactions').delete().eq('id', transactionId)
  if (error) throw error
}

export async function saveTransactionsBatch(
  userId: string,
  householdId: string,
  inputs: TransactionInput[],
): Promise<Transaction[]> {
  const rows = inputs.map((input) => ({
    household_id: householdId,
    type: input.type,
    amount_cents: input.amount_cents,
    currency: input.currency,
    occurred_on: input.occurred_on,
    account_id: input.account_id,
    to_account_id: null,
    to_amount_cents: null,
    category_id: input.category_id ?? null,
    note: input.note?.trim() ? input.note.trim() : null,
    paid_by: input.paid_by,
    split_mode: input.split_mode,
    split_custom: input.split_custom ?? null,
    recurring_rule_id: input.recurring_rule_id ?? null,
    recurring_period: input.recurring_period ?? null,
    installment_group_id: input.installment_group_id ?? null,
    installment_number: input.installment_number ?? null,
    installment_total: input.installment_total ?? null,
    created_by: userId,
  }))

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const now = new Date().toISOString()
    const created: Transaction[] = rows.map((r) => ({ id: uid(), ...r, created_at: now }))
    store.transactions = [...created, ...store.transactions]
    writeLocal(store)
    return created
  }

  const { data, error } = await supabase.from('transactions').insert(rows).select('*')
  if (error) throw error
  return (data ?? []).map((t) => ({ ...(t as Transaction), amount_cents: Number(t.amount_cents) }))
}

export async function deleteInstallmentGroup(userId: string, groupId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.transactions = store.transactions.filter((t) => t.installment_group_id !== groupId)
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('transactions').delete().eq('installment_group_id', groupId)
  if (error) throw error
}

// ---------- Gastos fijos / recurrentes -----------------------------------

export async function getRecurringRules(userId: string, householdId: string): Promise<RecurringRule[]> {
  if (!isSupabaseConfigured || !supabase) {
    return (readLocal(userId).recurring_rules ?? []).filter((r) => r.active)
  }
  const { data, error } = await supabase
    .from('recurring_rules')
    .select('*')
    .eq('household_id', householdId)
    .eq('active', true)
    .order('day_of_month')
    .order('name')
  if (error) throw error
  return (data ?? []).map((r) => ({ ...(r as RecurringRule), amount_cents: Number(r.amount_cents) }))
}

export async function saveRecurringRule(
  userId: string,
  householdId: string,
  input: RecurringRuleInput,
): Promise<RecurringRule> {
  const payload = {
    household_id: householdId,
    name: input.name.trim(),
    type: input.type,
    amount_cents: input.amount_cents,
    currency: input.currency,
    account_id: input.account_id,
    category_id: input.category_id ?? null,
    day_of_month: input.day_of_month,
    paid_by: input.paid_by,
    split_mode: input.split_mode,
    note: input.note?.trim() ? input.note.trim() : null,
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const rules = store.recurring_rules ?? []
    if (input.id) {
      let updated!: RecurringRule
      store.recurring_rules = rules.map((r) => {
        if (r.id !== input.id) return r
        updated = { ...r, ...payload }
        return updated
      })
      writeLocal(store)
      return updated
    }
    const created: RecurringRule = { id: uid(), ...payload, active: true, created_at: new Date().toISOString() }
    store.recurring_rules = [...rules, created]
    writeLocal(store)
    return created
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('recurring_rules')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single()
    if (error) throw error
    return { ...(data as RecurringRule), amount_cents: Number(data.amount_cents) }
  }
  const { data, error } = await supabase.from('recurring_rules').insert(payload).select('*').single()
  if (error) throw error
  return { ...(data as RecurringRule), amount_cents: Number(data.amount_cents) }
}

export async function archiveRecurringRule(userId: string, ruleId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.recurring_rules = (store.recurring_rules ?? []).map((r) => (r.id === ruleId ? { ...r, active: false } : r))
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('recurring_rules').update({ active: false }).eq('id', ruleId)
  if (error) throw error
}

// ---------- Presupuestos -------------------------------------------------

export async function getBudgets(userId: string, householdId: string): Promise<Budget[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal(userId).budgets ?? []
  }
  const { data, error } = await supabase.from('budgets').select('*').eq('household_id', householdId)
  if (error) throw error
  return (data ?? []).map((b) => ({ ...(b as Budget), amount_cents: Number(b.amount_cents) }))
}

export async function saveBudget(userId: string, householdId: string, input: BudgetInput): Promise<Budget> {
  const payload = {
    household_id: householdId,
    category_id: input.category_id,
    amount_cents: input.amount_cents,
    currency: input.currency,
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const list = store.budgets ?? []
    const existing = list.find((b) => b.id === input.id || (b.category_id === input.category_id && b.currency === input.currency))
    if (existing) {
      const updated: Budget = { ...existing, amount_cents: input.amount_cents }
      store.budgets = list.map((b) => (b.id === existing.id ? updated : b))
      writeLocal(store)
      return updated
    }
    const created: Budget = { id: uid(), ...payload, created_at: new Date().toISOString() }
    store.budgets = [...list, created]
    writeLocal(store)
    return created
  }

  const { data, error } = await supabase
    .from('budgets')
    .upsert(payload, { onConflict: 'household_id,category_id,currency' })
    .select('*')
    .single()
  if (error) throw error
  return { ...(data as Budget), amount_cents: Number(data.amount_cents) }
}

export async function deleteBudget(userId: string, budgetId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.budgets = (store.budgets ?? []).filter((b) => b.id !== budgetId)
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('budgets').delete().eq('id', budgetId)
  if (error) throw error
}

// ---------- Compensaciones ("Saldar") ------------------------------------

export async function getSettlements(userId: string, householdId: string): Promise<Settlement[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal(userId).settlements ?? []
  }
  const { data, error } = await supabase
    .from('settlements')
    .select('*')
    .eq('household_id', householdId)
    .order('settled_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((s) => ({ ...(s as Settlement), amount_cents: Number(s.amount_cents) }))
}

export async function createSettlement(
  userId: string,
  householdId: string,
  input: SettlementInput,
): Promise<Settlement> {
  const payload = {
    household_id: householdId,
    from_user_id: input.from_user_id,
    to_user_id: input.to_user_id,
    amount_cents: input.amount_cents,
    currency: input.currency,
    period: input.period,
    settled_on: input.settled_on,
    note: input.note?.trim() ? input.note.trim() : null,
    created_by: userId,
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const created: Settlement = { id: uid(), ...payload, created_at: new Date().toISOString() }
    store.settlements = [created, ...(store.settlements ?? [])]
    writeLocal(store)
    return created
  }

  const { data, error } = await supabase.from('settlements').insert(payload).select('*').single()
  if (error) throw error
  return { ...(data as Settlement), amount_cents: Number(data.amount_cents) }
}

export async function deleteSettlement(userId: string, settlementId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.settlements = (store.settlements ?? []).filter((s) => s.id !== settlementId)
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('settlements').delete().eq('id', settlementId)
  if (error) throw error
}

// ---------- Metas de ahorro ----------------------------------------------

export async function getSavingsGoals(userId: string, householdId: string): Promise<SavingsGoal[]> {
  if (!isSupabaseConfigured || !supabase) {
    return (readLocal(userId).savings_goals ?? []).filter((g) => !g.archived)
  }
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('household_id', householdId)
    .eq('archived', false)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((g) => ({
    ...(g as SavingsGoal),
    target_cents: Number(g.target_cents),
    current_cents: Number(g.current_cents),
  }))
}

export async function saveSavingsGoal(
  userId: string,
  householdId: string,
  input: SavingsGoalInput,
): Promise<SavingsGoal> {
  const payload = {
    household_id: householdId,
    name: input.name.trim(),
    target_cents: input.target_cents,
    current_cents: Math.max(0, input.current_cents),
    currency: input.currency,
    target_date: input.target_date || null,
    icon: input.icon,
    color: input.color,
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    const list = store.savings_goals ?? []
    if (input.id) {
      let updated!: SavingsGoal
      store.savings_goals = list.map((g) => {
        if (g.id !== input.id) return g
        updated = { ...g, ...payload }
        return updated
      })
      writeLocal(store)
      return updated
    }
    const created: SavingsGoal = { id: uid(), ...payload, archived: false, created_at: new Date().toISOString() }
    store.savings_goals = [created, ...list]
    writeLocal(store)
    return created
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('savings_goals')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single()
    if (error) throw error
    return { ...(data as SavingsGoal), target_cents: Number(data.target_cents), current_cents: Number(data.current_cents) }
  }
  const { data, error } = await supabase.from('savings_goals').insert(payload).select('*').single()
  if (error) throw error
  return { ...(data as SavingsGoal), target_cents: Number(data.target_cents), current_cents: Number(data.current_cents) }
}

export async function archiveSavingsGoal(userId: string, goalId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal(userId)
    store.savings_goals = (store.savings_goals ?? []).map((g) => (g.id === goalId ? { ...g, archived: true } : g))
    writeLocal(store)
    return
  }
  const { error } = await supabase.from('savings_goals').update({ archived: true }).eq('id', goalId)
  if (error) throw error
}
