import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import * as repo from '@/lib/repository'
import type {
  AccountInput,
  BudgetInput,
  CategoryInput,
  RecurringRuleInput,
  SavingsGoalInput,
  SettlementInput,
  SplitMode,
  TransactionInput,
} from '@/lib/types'

export const queryKeys = {
  household: (userId: string) => ['household', userId] as const,
  accounts: (hid: string) => ['accounts', hid] as const,
  categories: (hid: string) => ['categories', hid] as const,
  transactions: (hid: string) => ['transactions', hid] as const,
  recurring: (hid: string) => ['recurring', hid] as const,
  budgets: (hid: string) => ['budgets', hid] as const,
  settlements: (hid: string) => ['settlements', hid] as const,
  goals: (hid: string) => ['goals', hid] as const,
}

export function useHousehold() {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.household(user?.id ?? 'anon'),
    queryFn: () => repo.getActiveHousehold(user!.id),
    enabled: Boolean(user),
  })
}

export function useAccounts(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.accounts(householdId ?? ''),
    queryFn: () => repo.getAccounts(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useCategories(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.categories(householdId ?? ''),
    queryFn: () => repo.getCategories(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useTransactions(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.transactions(householdId ?? ''),
    queryFn: () => repo.getTransactions(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useRecurringRules(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.recurring(householdId ?? ''),
    queryFn: () => repo.getRecurringRules(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useBudgets(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.budgets(householdId ?? ''),
    queryFn: () => repo.getBudgets(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useSettlements(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.settlements(householdId ?? ''),
    queryFn: () => repo.getSettlements(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

export function useSavingsGoals(householdId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.goals(householdId ?? ''),
    queryFn: () => repo.getSavingsGoals(user!.id, householdId!),
    enabled: Boolean(user && householdId),
  })
}

/** Suscripción en tiempo real a cambios de la pareja en Supabase. */
export function useHouseholdRealtime(householdId: string | undefined) {
  const qc = useQueryClient()

  useEffect(() => {
    const client = supabase
    if (!isSupabaseConfigured || !client || !householdId) return

    const channel = client
      .channel(`household-${householdId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.transactions(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'accounts', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.accounts(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.categories(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recurring_rules', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.recurring(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budgets', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.budgets(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'settlements', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.settlements(householdId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'savings_goals', filter: `household_id=eq.${householdId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.goals(householdId) }),
      )
      .subscribe()

    return () => {
      client.removeChannel(channel)
    }
  }, [householdId, qc])
}

// ---------- Mutaciones ---------------------------------------------------

export function useSaveTransaction(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: TransactionInput) => repo.saveTransaction(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.transactions(householdId) })
    },
  })
}

export function useDeleteTransaction(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.deleteTransaction(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.transactions(householdId) })
    },
  })
}

export function useSaveTransactionsBatch(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (inputs: TransactionInput[]) => repo.saveTransactionsBatch(user!.id, householdId!, inputs),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.transactions(householdId) })
    },
  })
}

export function useDeleteInstallmentGroup(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (groupId: string) => repo.deleteInstallmentGroup(user!.id, groupId),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.transactions(householdId) })
    },
  })
}

export function useSaveRecurringRule(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: RecurringRuleInput) => repo.saveRecurringRule(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.recurring(householdId) })
    },
  })
}

export function useArchiveRecurringRule(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.archiveRecurringRule(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.recurring(householdId) })
    },
  })
}

export function useSaveBudget(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: BudgetInput) => repo.saveBudget(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.budgets(householdId) })
    },
  })
}

export function useDeleteBudget(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.deleteBudget(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.budgets(householdId) })
    },
  })
}

export function useCreateSettlement(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SettlementInput) => repo.createSettlement(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.settlements(householdId) })
    },
  })
}

export function useDeleteSettlement(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.deleteSettlement(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.settlements(householdId) })
    },
  })
}

export function useSaveSavingsGoal(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SavingsGoalInput) => repo.saveSavingsGoal(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.goals(householdId) })
    },
  })
}

export function useArchiveSavingsGoal(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.archiveSavingsGoal(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.goals(householdId) })
    },
  })
}

export function useSaveAccount(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AccountInput) => repo.saveAccount(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.accounts(householdId) })
    },
  })
}

export function useArchiveAccount(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.archiveAccount(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.accounts(householdId) })
    },
  })
}

export function useSaveCategory(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoryInput) => repo.saveCategory(user!.id, householdId!, input),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.categories(householdId) })
    },
  })
}

export function useArchiveCategory(householdId: string | undefined) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.archiveCategory(user!.id, id),
    onSuccess: () => {
      if (householdId) qc.invalidateQueries({ queryKey: queryKeys.categories(householdId) })
    },
  })
}

export function useHouseholdMutations() {
  const { user } = useAuth()
  const qc = useQueryClient()

  const invalidate = () => {
    if (user) qc.invalidateQueries({ queryKey: queryKeys.household(user.id) })
  }

  return {
    create: useMutation({
      mutationFn: (name: string) => repo.createHousehold(user!.id, name),
      onSuccess: invalidate,
    }),
    join: useMutation({
      mutationFn: (code: string) => repo.joinHousehold(code),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: { name?: string; default_split_mode?: SplitMode } }) =>
        repo.updateHousehold(user!.id, id, patch),
      onSuccess: invalidate,
    }),
    updateMemberName: useMutation({
      mutationFn: ({ targetUserId, displayName }: { targetUserId: string; displayName: string }) =>
        repo.updateMemberName(user!.id, targetUserId, displayName),
      onSuccess: invalidate,
    }),
    updateProfile: useMutation({
      mutationFn: ({
        targetUserId,
        patch,
      }: {
        targetUserId: string
        patch: { display_name?: string; avatar_color?: string; avatar_url?: string | null }
      }) => repo.updateProfile(user!.id, targetUserId, patch),
      onSuccess: invalidate,
    }),
    updateMemberIncome: useMutation({
      mutationFn: ({
        householdId,
        targetUserId,
        monthlyIncomeCents,
      }: {
        householdId: string
        targetUserId: string
        monthlyIncomeCents: number
      }) => repo.updateMemberIncome(user!.id, householdId, targetUserId, monthlyIncomeCents),
      onSuccess: invalidate,
    }),
    createInvite: useMutation({
      mutationFn: (householdId: string) => repo.createInvite(user!.id, householdId),
    }),
  }
}
