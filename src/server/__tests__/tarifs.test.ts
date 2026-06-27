import { describe, it, expect } from 'vitest'
import { z } from 'zod'

const priceSchema = z.preprocess(
  v => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().positive().nullable()
)

describe('price validation schema', () => {
  it('accepte un prix positif', () => {
    expect(priceSchema.parse(50)).toBe(50)
    expect(priceSchema.parse('120.50')).toBe(120.5)
  })

  it('accepte null pour prix non renseigné', () => {
    expect(priceSchema.parse(null)).toBeNull()
    expect(priceSchema.parse('')).toBeNull()
    expect(priceSchema.parse(undefined)).toBeNull()
  })

  it('rejette un prix négatif, zéro ou non numérique', () => {
    expect(() => priceSchema.parse(-10)).toThrow()
    expect(() => priceSchema.parse(0)).toThrow()
    expect(() => priceSchema.parse('abc')).toThrow()
  })
})
