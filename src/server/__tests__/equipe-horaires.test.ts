// src/server/__tests__/equipe-horaires.test.ts
import { describe, it, expect } from 'vitest'
import { horaireSchema } from '../fns/equipes'

describe('horaireSchema', () => {
  it('accepte un créneau complet', () => {
    const result = horaireSchema.parse({ jour: 'Lundi', heure: '18h-20h', lieu: 'Gymnase A', sort_order: 0 })
    expect(result).toEqual({ jour: 'Lundi', heure: '18h-20h', lieu: 'Gymnase A', sort_order: 0 })
  })

  it('applique lieu vide et sort_order 0 par défaut', () => {
    const result = horaireSchema.parse({ jour: 'Lundi', heure: '18h-20h' })
    expect(result.lieu).toBe('')
    expect(result.sort_order).toBe(0)
  })

  it('rejette un jour vide', () => {
    expect(() => horaireSchema.parse({ jour: '', heure: '18h-20h' })).toThrow()
  })

  it('rejette une heure vide', () => {
    expect(() => horaireSchema.parse({ jour: 'Lundi', heure: '' })).toThrow()
  })

  it('accepte lieu vide explicitement', () => {
    const result = horaireSchema.parse({ jour: 'Mercredi', heure: '19h-21h', lieu: '' })
    expect(result.lieu).toBe('')
  })
})
