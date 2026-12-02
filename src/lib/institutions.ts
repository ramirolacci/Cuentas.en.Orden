import type { AccountType } from './types'

export interface Institution {
  id: string
  name: string
  /** Monograma corto que se muestra en el badge */
  badge: string
  color: string
  defaultType: AccountType
  group: 'wallet' | 'bank' | 'card' | 'cash'
}

/** Catálogo de bancos, billeteras virtuales y tarjetas más usados en Argentina. */
export const INSTITUTIONS: Institution[] = [
  // Billeteras virtuales
  { id: 'mercadopago', name: 'Mercado Pago', badge: 'MP', color: '#009EE3', defaultType: 'wallet', group: 'wallet' },
  { id: 'naranjax', name: 'Naranja X', badge: 'NX', color: '#FF6B00', defaultType: 'wallet', group: 'wallet' },
  { id: 'uala', name: 'Ualá', badge: 'U', color: '#E6324B', defaultType: 'wallet', group: 'wallet' },
  { id: 'personalpay', name: 'Personal Pay', badge: 'PP', color: '#5E2CED', defaultType: 'wallet', group: 'wallet' },
  { id: 'cuentadni', name: 'Cuenta DNI', badge: 'DNI', color: '#007A3D', defaultType: 'wallet', group: 'wallet' },
  { id: 'modo', name: 'MODO', badge: 'MD', color: '#00A859', defaultType: 'wallet', group: 'wallet' },
  { id: 'prex', name: 'Prex', badge: 'PX', color: '#6A1B9A', defaultType: 'wallet', group: 'wallet' },
  { id: 'lemon', name: 'Lemon', badge: 'LM', color: '#00B884', defaultType: 'wallet', group: 'wallet' },
  { id: 'belo', name: 'Belo', badge: 'BL', color: '#4F46E5', defaultType: 'wallet', group: 'wallet' },

  // Bancos
  { id: 'galicia', name: 'Galicia', badge: 'GAL', color: '#FF5A00', defaultType: 'bank', group: 'bank' },
  { id: 'santander', name: 'Santander', badge: 'SAN', color: '#EC0000', defaultType: 'bank', group: 'bank' },
  { id: 'bbva', name: 'BBVA', badge: 'BBVA', color: '#004481', defaultType: 'bank', group: 'bank' },
  { id: 'brubank', name: 'Brubank', badge: 'BRU', color: '#6C47FF', defaultType: 'bank', group: 'bank' },
  { id: 'macro', name: 'Macro', badge: 'MAC', color: '#003366', defaultType: 'bank', group: 'bank' },
  { id: 'nacion', name: 'Banco Nación', badge: 'BNA', color: '#005CA9', defaultType: 'bank', group: 'bank' },
  { id: 'provincia', name: 'Banco Provincia', badge: 'BAP', color: '#006B3F', defaultType: 'bank', group: 'bank' },
  { id: 'icbc', name: 'ICBC', badge: 'ICBC', color: '#C8102E', defaultType: 'bank', group: 'bank' },
  { id: 'supervielle', name: 'Supervielle', badge: 'SUP', color: '#D50032', defaultType: 'bank', group: 'bank' },
  { id: 'patagonia', name: 'Patagonia', badge: 'PAT', color: '#004A99', defaultType: 'bank', group: 'bank' },
  { id: 'credicoop', name: 'Credicoop', badge: 'CRE', color: '#007A5E', defaultType: 'bank', group: 'bank' },
  { id: 'hipotecario', name: 'Hipotecario', badge: 'BH', color: '#E65100', defaultType: 'bank', group: 'bank' },

  // Tarjetas y efectivo
  { id: 'visa', name: 'Visa', badge: 'VISA', color: '#1A1F71', defaultType: 'credit_card', group: 'card' },
  { id: 'mastercard', name: 'Mastercard', badge: 'MC', color: '#EB001B', defaultType: 'credit_card', group: 'card' },
  { id: 'amex', name: 'Amex', badge: 'AMEX', color: '#006FCF', defaultType: 'credit_card', group: 'card' },
  { id: 'efectivo', name: 'Efectivo', badge: '$', color: '#1D5C63', defaultType: 'cash', group: 'cash' },
]

export const BRAND_PREFIX = 'brand:'

export function getInstitutionFromIcon(icon: string | null | undefined): Institution | null {
  if (!icon || !icon.startsWith(BRAND_PREFIX)) return null
  const id = icon.slice(BRAND_PREFIX.length)
  return INSTITUTIONS.find((inst) => inst.id === id) ?? null
}

export function toBrandIcon(institutionId: string): string {
  return `${BRAND_PREFIX}${institutionId}`
}
