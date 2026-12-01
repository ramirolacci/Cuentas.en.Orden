import { create } from 'zustand'
import type { Transaction } from '@/lib/types'

interface UiState {
  txSheetOpen: boolean
  editingTx: Transaction | null
  openNewTx: () => void
  openEditTx: (tx: Transaction) => void
  closeTxSheet: () => void
}

export const useUiStore = create<UiState>((set) => ({
  txSheetOpen: false,
  editingTx: null,
  openNewTx: () => set({ txSheetOpen: true, editingTx: null }),
  openEditTx: (tx) => set({ txSheetOpen: true, editingTx: tx }),
  closeTxSheet: () => set({ txSheetOpen: false, editingTx: null }),
}))
