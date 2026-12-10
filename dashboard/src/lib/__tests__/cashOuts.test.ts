import { describe, expect, it } from 'vitest'
import { originalOf, standingTotal, stepLabel, toCashOut, type CashOutRow } from '../cashOuts'

const row = (over: Partial<CashOutRow> = {}): CashOutRow => ({
  id: 'co1',
  at: '2026-12-10T01:00:00Z',
  by_name: 'Store owner',
  amount: 150,
  reason: 'Supplies',
  note: null,
  status: 'Edited',
  voided_at: null,
  voided_by: null,
  events: [
    { type: 'recorded', at: '2026-12-10T01:00:00Z', by: 'Store owner', amount: 200, reason: 'Supplies' },
    { type: 'edited', at: '2026-12-10T02:00:00Z', by: 'Store owner', amount: 150, reason: 'Supplies', why: 'typo' },
  ],
  ...over,
})

describe('cash outs', () => {
  it('keeps the original input as the first step of the trail', () => {
    expect(originalOf(row())?.amount).toBe(200)
  })

  it('counts only entries that still stand', () => {
    const rows = [row({ amount: 100 }), row({ id: 'co2', amount: 50, status: 'Voided' }), row({ id: 'co3', amount: 25.5, status: 'Recorded' })]
    expect(standingTotal(rows)).toBe(125.5)
  })

  it('turns string amounts from the database into numbers', () => {
    const r = toCashOut({ ...row(), amount: '150.00' as unknown as number })
    expect(r.amount).toBe(150)
    expect(typeof r.events[0].amount).toBe('number')
  })

  it('labels each step', () => {
    expect(row().events.map(stepLabel)).toEqual(['Recorded', 'Edited'])
  })
})
