/**
 * Utilidades de dinero.
 *
 * REGLA DE ORO: todos los montos se manejan como ENTEROS en centavos
 * (minor units). Nunca usar floats para guardar o sumar dinero.
 */

export const CURRENCIES = ['ARS', 'USD'] as const
export type Currency = (typeof CURRENCIES)[number]

export interface Money {
  /** Monto en centavos (entero). */
  cents: number
  currency: Currency
}

const formatters = new Map<string, Intl.NumberFormat>()

function getFormatter(currency: Currency, withDecimals: boolean) {
  const key = `${currency}-${withDecimals}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: withDecimals ? 2 : 0,
      maximumFractionDigits: withDecimals ? 2 : 0,
    })
    formatters.set(key, f)
  }
  return f
}

/**
 * Formatea centavos a texto: 1234567 ARS → "$ 12.345,67".
 * Con `compact`, oculta decimales si el monto es entero (→ "$ 12.345").
 */
export function formatMoney(
  cents: number,
  currency: Currency = 'ARS',
  opts: { compact?: boolean; signed?: boolean } = {},
): string {
  assertInteger(cents)
  const hasDecimals = cents % 100 !== 0
  const text = getFormatter(currency, !opts.compact || hasDecimals)
    .format(Math.abs(cents) / 100)
    // Intl usa NBSP; lo normalizamos para consistencia
    .replace(/\u00a0/g, ' ')
  const usdPrefix = currency === 'USD' ? 'US' : ''
  const sign = cents < 0 ? '-' : opts.signed && cents > 0 ? '+' : ''
  return `${sign}${usdPrefix}${text}`
}

/**
 * Convierte lo que escribe el usuario a centavos.
 * Acepta formato argentino: "12.345,67", "12345,6", "1500", "$ 1.500".
 * Devuelve null si no es un número válido.
 */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.replace(/[^\d.,-]/g, '').trim()
  if (!cleaned || cleaned === '-') return null

  let normalized: string
  const lastComma = cleaned.lastIndexOf(',')
  if (lastComma >= 0) {
    // Coma = separador decimal; puntos = miles
    normalized = cleaned.slice(0, lastComma).replace(/[.,]/g, '') + '.' + cleaned.slice(lastComma + 1)
  } else {
    // Sin coma: puntos son miles si hay grupos de 3 dígitos ("1.500.000")
    const parts = cleaned.split('.')
    const looksLikeThousands = parts.length > 1 && parts.slice(1).every((p) => p.length === 3)
    normalized = looksLikeThousands ? parts.join('') : cleaned
  }

  if (!/^-?\d*(\.\d{0,2})?$/.test(normalized)) return null
  const value = Number(normalized)
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100)
}

/**
 * Formatea en vivo lo que escribe el usuario con separadores de miles argentinos
 * y hasta 2 decimales tras la coma: "1800000" → "1.800.000", "1800000,5" → "1.800.000,5".
 */
export function formatMoneyInputLive(raw: string, opts?: { allowNegative?: boolean }): string {
  const isNeg = Boolean(opts?.allowNegative && raw.trimStart().startsWith('-'))
  const cleaned = raw.replace(/[^\d,]/g, '')
  if (!cleaned) return isNeg ? '-' : ''

  const commaIdx = cleaned.indexOf(',')
  const intRaw = (commaIdx >= 0 ? cleaned.slice(0, commaIdx) : cleaned).replace(/^0+(?=\d)/, '')
  const decRaw = commaIdx >= 0 ? cleaned.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2) : null

  const intFormatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const prefix = isNeg ? '-' : ''
  if (decRaw !== null) {
    return `${prefix}${intFormatted || '0'},${decRaw}`
  }
  return `${prefix}${intFormatted}`
}

/** Suma segura de centavos. */
export function sumCents(values: number[]): number {
  return values.reduce((acc, v) => {
    assertInteger(v)
    return acc + v
  }, 0)
}

/**
 * Divide un monto en partes proporcionales sin perder centavos.
 * El resto se reparte de a 1 centavo empezando por las partes con mayor fracción.
 * Ej: splitByWeights(1000, [1, 1, 1]) → [334, 333, 333]
 */
export function splitByWeights(cents: number, weights: number[]): number[] {
  assertInteger(cents)
  const total = weights.reduce((a, b) => a + b, 0)
  if (weights.length === 0 || total <= 0) throw new Error('Pesos inválidos')

  const raw = weights.map((w) => (cents * w) / total)
  const floors = raw.map(Math.floor)
  let remainder = cents - floors.reduce((a, b) => a + b, 0)

  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)

  for (const { i } of order) {
    if (remainder <= 0) break
    floors[i]! += 1
    remainder -= 1
  }
  return floors
}

function assertInteger(n: number) {
  if (!Number.isInteger(n)) throw new Error(`El monto debe ser entero en centavos: ${n}`)
}
