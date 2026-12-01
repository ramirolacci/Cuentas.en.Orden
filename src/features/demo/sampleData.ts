/**
 * DATOS DE MUESTRA — solo para la vista previa de la Fase 0.
 * Se reemplazan por datos reales de Supabase en la Fase 1.
 */
export const demoSummary = {
  incomeCents: 185000000,
  expenseCents: 112345000,
  budgetCents: 140000000,
}

export const demoUpcoming = [
  { id: '1', name: 'Alquiler', dueInDays: 2, cents: 45000000, icon: 'home', color: '#0f766e' },
  { id: '2', name: 'Visa — resumen', dueInDays: 5, cents: 38750000, icon: 'receipt', color: '#64748b' },
  { id: '3', name: 'Internet', dueInDays: 9, cents: 2899000, icon: 'zap', color: '#ca8a04' },
]

export const demoTransactions = [
  { id: 't1', title: 'Coto', category: 'Supermercado', icon: 'cart', color: '#16a34a', cents: 8754000, kind: 'expense' as const, who: 'R', when: 'Hoy' },
  { id: 't2', title: 'Pedidos Ya', category: 'Salidas y delivery', icon: 'food', color: '#ea580c', cents: 2150000, kind: 'expense' as const, who: 'P', when: 'Hoy' },
  { id: 't3', title: 'Sueldo', category: 'Sueldo', icon: 'briefcase', color: '#059669', cents: 95000000, kind: 'income' as const, who: 'R', when: 'Ayer' },
  { id: 't4', title: 'Netflix', category: 'Suscripciones', icon: 'tv', color: '#db2777', cents: 1199900, kind: 'expense' as const, who: 'P', when: 'Ayer' },
]

export const demoBudgets = [
  { id: 'b1', name: 'Supermercado', icon: 'cart', color: '#16a34a', spent: 31200000, limit: 40000000 },
  { id: 'b2', name: 'Salidas y delivery', icon: 'food', color: '#ea580c', spent: 17800000, limit: 20000000 },
  { id: 'b3', name: 'Transporte', icon: 'bus', color: '#2563eb', spent: 6400000, limit: 12000000 },
  { id: 'b4', name: 'Ropa', icon: 'shirt', color: '#9333ea', spent: 9500000, limit: 8000000 },
]
