import { create } from 'zustand'
import type { Transaction } from '@/lib/types'

interface UiState {
  txSheetOpen: boolean
  editingTx: Transaction | null
  profileOpen: boolean
  openNewTx: () => void
  openEditTx: (tx: Transaction) => void
  closeTxSheet: () => void
  openProfile: () => void
  closeProfile: () => void
}

export const useUiStore = create<UiState>((set) => ({
  txSheetOpen: false,
  editingTx: null,
  profileOpen: false,
  openNewTx: () => set({ txSheetOpen: true, editingTx: null }),
  openEditTx: (tx) => set({ txSheetOpen: true, editingTx: tx }),
  closeTxSheet: () => set({ txSheetOpen: false, editingTx: null }),
  openProfile: () => set({ profileOpen: true }),
  closeProfile: () => set({ profileOpen: false }),
}))
