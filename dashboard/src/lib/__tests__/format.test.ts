import { describe, expect, it } from 'vitest'
import { manilaDateTime, peso } from '../format'

describe('format', () => {
  it('formats pesos', () => {
    expect(peso(1234.5)).toBe('₱1,234.50')
  })
  it('formats Manila date and time', () => {
    const s = manilaDateTime('2026-11-17T16:30:00Z')
    expect(s).toContain('Nov 18')
    expect(s).toContain('12:30 AM')
  })
})
