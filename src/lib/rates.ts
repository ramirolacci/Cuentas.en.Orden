import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useQuery } from '@tanstack/react-query'

export type DollarType = 'mep' | 'blue' | 'oficial'

export interface DollarQuote {
  type: DollarType
  label: string
  buy: number
  sell: number
  updatedAt: string
}

export interface ExchangeRates {
  quotes: Record<DollarType, DollarQuote>
  fetchedAt: string
  isFallback?: boolean
}

const CACHE_KEY = 'cuentas_en_orden_rates_v1'

const FALLBACK_RATES: ExchangeRates = {
  quotes: {
    oficial: { type: 'oficial', label: 'Oficial', buy: 1050, sell: 1100, updatedAt: '' },
    mep: { type: 'mep', label: 'MEP', buy: 1180, sell: 1200, updatedAt: '' },
    blue: { type: 'blue', label: 'Blue', buy: 1200, sell: 1230, updatedAt: '' },
  },
  fetchedAt: '',
  isFallback: true,
}

interface RatesPrefState {
  preferredType: DollarType
  setPreferredType: (t: DollarType) => void
}

export const useRatesPrefStore = create<RatesPrefState>()(
  persist(
    (set) => ({
      preferredType: 'mep',
      setPreferredType: (preferredType) => set({ preferredType }),
    }),
    { name: 'cuentas-rates-pref' },
  ),
)

interface DolarApiRow {
  casa: string
  compra: number
  venta: number
  fechaActualizacion: string
}

export async function fetchExchangeRates(): Promise<ExchangeRates> {
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares')
    if (!res.ok) throw new Error('Error consultando cotizaciones')
    const rows = (await res.json()) as DolarApiRow[]

    const find = (casa: string, fallback: DollarQuote, label: string): DollarQuote => {
      const row = rows.find((r) => r.casa === casa)
      if (!row || !row.venta) return fallback
      return {
        type: fallback.type,
        label,
        buy: Number(row.compra || row.venta),
        sell: Number(row.venta),
        updatedAt: row.fechaActualizacion,
      }
    }

    const result: ExchangeRates = {
      quotes: {
        oficial: find('oficial', FALLBACK_RATES.quotes.oficial, 'Oficial'),
        mep: find('bolsa', FALLBACK_RATES.quotes.mep, 'MEP'),
        blue: find('blue', FALLBACK_RATES.quotes.blue, 'Blue'),
      },
      fetchedAt: new Date().toISOString(),
    }

    localStorage.setItem(CACHE_KEY, JSON.stringify(result))
    return result
  } catch {
    try {
      const cached = localStorage.getItem(CACHE_KEY)
      if (cached) return JSON.parse(cached) as ExchangeRates
    } catch {
      // ignore
    }
    return FALLBACK_RATES
  }
}

export function useExchangeRates() {
  return useQuery({
    queryKey: ['exchange-rates'],
    queryFn: fetchExchangeRates,
    staleTime: 15 * 60_000, // 15 min
    gcTime: 60 * 60_000,
    retry: 1,
  })
}
