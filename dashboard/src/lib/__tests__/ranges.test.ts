import { describe, expect, it } from 'vitest'
import { manilaDay, rangeBounds } from '../ranges'

const DAY = 24 * 60 * 60 * 1000
const now = new Date('2026-11-17T10:00:00Z') // 18:00 Manila, Nov 17

describe('manilaDay', () => {
  it('buckets in Manila time', () => {
    expect(manilaDay('2026-11-17T16:30:00Z')).toBe('2026-11-18')
    expect(manilaDay('2026-11-17T15:59:00Z')).toBe('2026-11-17')
  })
})

describe('rangeBounds', () => {
  it('7d spans 7 days and the previous range ends where it starts', () => {
    const b = rangeBounds('7d', now)
    expect(b.to.getTime() - b.from.getTime()).toBe(7 * DAY)
    expect(b.prevTo.getTime()).toBe(b.from.getTime())
    expect(b.from.toISOString()).toBe('2026-11-10T16:00:00.000Z')
    expect(b.to.toISOString()).toBe('2026-11-17T16:00:00.000Z')
  })
  it('today is one Manila day', () => {
    const b = rangeBounds('today', now)
    expect(b.from.toISOString()).toBe('2026-11-16T16:00:00.000Z')
    expect(b.to.getTime() - b.from.getTime()).toBe(DAY)
  })
  it('month runs from the 1st to the start of tomorrow', () => {
    const b = rangeBounds('month', now)
    expect(b.from.toISOString()).toBe('2026-10-31T16:00:00.000Z')
    expect(b.to.toISOString()).toBe('2026-11-17T16:00:00.000Z')
    expect(b.prevTo.getTime()).toBe(b.from.getTime())
  })
  it('custom includes the whole last day', () => {
    const b = rangeBounds('custom', now, { from: '2026-11-01', to: '2026-11-03' })
    expect(b.from.toISOString()).toBe('2026-10-31T16:00:00.000Z')
    expect(b.to.toISOString()).toBe('2026-11-03T16:00:00.000Z')
    expect(b.to.getTime() - b.from.getTime()).toBe(3 * DAY)
    expect(b.prevFrom.getTime()).toBe(b.from.getTime() - 3 * DAY)
  })
})
