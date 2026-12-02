import { describe, expect, it } from 'vitest'
import { formatMoney, formatMoneyInputLive, parseMoneyInput, splitByWeights, sumCents } from './money'

describe('formatMoney', () => {
  it('formatea pesos con separadores argentinos', () => {
    expect(formatMoney(1234567, 'ARS')).toBe('$ 12.345,67')
  })
  it('modo compacto oculta decimales cuando el monto es entero', () => {
    expect(formatMoney(150000, 'ARS', { compact: true })).toBe('$ 1.500')
    expect(formatMoney(150050, 'ARS', { compact: true })).toBe('$ 1.500,50')
  })
  it('distingue dólares', () => {
    expect(formatMoney(10000, 'USD')).toBe('US$ 100,00')
  })
  it('muestra signos', () => {
    expect(formatMoney(-500, 'ARS')).toBe('-$ 5,00')
    expect(formatMoney(500, 'ARS', { signed: true })).toBe('+$ 5,00')
  })
  it('rechaza montos no enteros', () => {
    expect(() => formatMoney(1.5)).toThrow()
  })
})

describe('parseMoneyInput', () => {
  it.each([
    ['1500', 150000],
    ['1.500', 150000],
    ['1.500.000', 150000000],
    ['12.345,67', 1234567],
    ['12345,6', 1234560],
    ['$ 2.000,5', 200050],
    ['0,1', 10],
    ['10.5', 1050],
  ])('"%s" → %i centavos', (input, expected) => {
    expect(parseMoneyInput(input)).toBe(expected)
  })
  it('devuelve null en entradas inválidas', () => {
    expect(parseMoneyInput('')).toBeNull()
    expect(parseMoneyInput('abc')).toBeNull()
    expect(parseMoneyInput('1,234,5')).toBe(123450) // coma final = decimal
    expect(parseMoneyInput('1,999')).toBeNull() // más de 2 decimales
  })
})

describe('splitByWeights', () => {
  it('divide 50/50 sin perder centavos', () => {
    expect(splitByWeights(1001, [1, 1])).toEqual([501, 500])
  })
  it('divide proporcional a ingresos', () => {
    // Ingresos 600k y 400k → 60% / 40%
    expect(splitByWeights(100000, [600000, 400000])).toEqual([60000, 40000])
  })
  it('la suma siempre coincide con el total', () => {
    const parts = splitByWeights(99999, [3, 7, 11])
    expect(sumCents(parts)).toBe(99999)
  })
})

describe('formatMoneyInputLive', () => {
  it.each([
    ['', ''],
    ['1800000', '1.800.000'],
    ['1.800.000', '1.800.000'],
    ['12345,6', '12.345,6'],
    ['12345,678', '12.345,67'],
    [',5', '0,5'],
    ['000500', '500'],
  ])('"%s" → "%s"', (input, expected) => {
    expect(formatMoneyInputLive(input)).toBe(expected)
  })
})
