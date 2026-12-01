import {
  Bus,
  Car,
  Dumbbell,
  GraduationCap,
  Gift,
  HeartPulse,
  Home,
  type LucideIcon,
  PawPrint,
  PiggyBank,
  Plane,
  Receipt,
  Shirt,
  ShoppingCart,
  Sparkles,
  Tv,
  UtensilsCrossed,
  Wallet,
  Wrench,
  Zap,
  Briefcase,
  TrendingUp,
  CircleDollarSign,
} from 'lucide-react'

export type CategoryKind = 'expense' | 'income'
/** Clasificación 50/30/20: necesidades, deseos, ahorro. */
export type BudgetGroup = 'needs' | 'wants' | 'savings'

export interface DefaultCategory {
  key: string
  name: string
  kind: CategoryKind
  icon: string
  color: string
  group?: BudgetGroup
}

/** Íconos disponibles para categorías (se guardan por nombre en la base). */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  home: Home,
  cart: ShoppingCart,
  zap: Zap,
  bus: Bus,
  car: Car,
  health: HeartPulse,
  food: UtensilsCrossed,
  tv: Tv,
  paw: PawPrint,
  education: GraduationCap,
  shirt: Shirt,
  plane: Plane,
  gift: Gift,
  gym: Dumbbell,
  wrench: Wrench,
  receipt: Receipt,
  sparkles: Sparkles,
  piggy: PiggyBank,
  wallet: Wallet,
  briefcase: Briefcase,
  trending: TrendingUp,
  dollar: CircleDollarSign,
}

/** Set inicial de categorías pensado para una pareja en Argentina. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  // Gastos — necesidades
  { key: 'vivienda', name: 'Vivienda', kind: 'expense', icon: 'home', color: '#0f766e', group: 'needs' },
  { key: 'super', name: 'Supermercado', kind: 'expense', icon: 'cart', color: '#16a34a', group: 'needs' },
  { key: 'servicios', name: 'Servicios', kind: 'expense', icon: 'zap', color: '#ca8a04', group: 'needs' },
  { key: 'transporte', name: 'Transporte', kind: 'expense', icon: 'bus', color: '#2563eb', group: 'needs' },
  { key: 'auto', name: 'Auto', kind: 'expense', icon: 'car', color: '#475569', group: 'needs' },
  { key: 'salud', name: 'Salud', kind: 'expense', icon: 'health', color: '#dc2626', group: 'needs' },
  { key: 'educacion', name: 'Educación', kind: 'expense', icon: 'education', color: '#7c3aed', group: 'needs' },
  { key: 'mascotas', name: 'Mascotas', kind: 'expense', icon: 'paw', color: '#a16207', group: 'needs' },
  { key: 'impuestos', name: 'Impuestos', kind: 'expense', icon: 'receipt', color: '#64748b', group: 'needs' },
  // Gastos — deseos
  { key: 'salidas', name: 'Salidas y delivery', kind: 'expense', icon: 'food', color: '#ea580c', group: 'wants' },
  { key: 'suscripciones', name: 'Suscripciones', kind: 'expense', icon: 'tv', color: '#db2777', group: 'wants' },
  { key: 'ropa', name: 'Ropa', kind: 'expense', icon: 'shirt', color: '#9333ea', group: 'wants' },
  { key: 'viajes', name: 'Viajes', kind: 'expense', icon: 'plane', color: '#0891b2', group: 'wants' },
  { key: 'regalos', name: 'Regalos', kind: 'expense', icon: 'gift', color: '#e11d48', group: 'wants' },
  { key: 'deporte', name: 'Deporte', kind: 'expense', icon: 'gym', color: '#059669', group: 'wants' },
  { key: 'hogar', name: 'Hogar y mantenimiento', kind: 'expense', icon: 'wrench', color: '#78716c', group: 'needs' },
  { key: 'otros', name: 'Otros', kind: 'expense', icon: 'sparkles', color: '#6b7280', group: 'wants' },
  // Ingresos
  { key: 'sueldo', name: 'Sueldo', kind: 'income', icon: 'briefcase', color: '#059669' },
  { key: 'extra', name: 'Ingreso extra', kind: 'income', icon: 'dollar', color: '#0d9488' },
  { key: 'inversiones', name: 'Inversiones', kind: 'income', icon: 'trending', color: '#2563eb' },
]

export function getCategoryIcon(icon: string): LucideIcon {
  return CATEGORY_ICONS[icon] ?? Sparkles
}
