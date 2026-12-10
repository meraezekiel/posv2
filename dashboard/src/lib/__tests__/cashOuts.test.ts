import { describe, expect, it } from 'vitest'
import { coverageNote, originalOf, standingTotal, stepLabel, timeNote, toCashOut, type CashOutEvent, type CashOutRow } from '../cashOuts'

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
  received_at: null,
  events: [
    { type: 'recorded', at: '2026-12-10T01:00:00Z', by: 'Store owner', amount: 200, reason: 'Supplies' },
    { type: 'edited', at: '2026-12-10T02:00:00Z', by: 'Store owner', amount: 150, reason: 'Supplies', why: 'typo' },
  ],
  ...over,
})

const step = (at: string, received_at?: string): CashOutEvent => ({
  type: 'recorded',
  at,
  by: 'Store owner',
  amount: 50,
  reason: 'Supplies',
  received_at,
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

describe('time check', () => {
  it('says nothing when the phone and server agree', () => {
    expect(timeNote(step('2026-12-10T01:00:00Z', '2026-12-10T01:00:20Z'))).toBe('')
  })

  it('says nothing for steps saved before the server stamped them', () => {
    expect(timeNote(step('2026-12-10T01:00:00Z'))).toBe('')
  })

  it('allows a short delay, such as a patchy signal', () => {
    expect(timeNote(step('2026-12-10T01:00:00Z', '2026-12-10T01:40:00Z'))).toBe('')
  })

  it('flags a step that reached the server hours after the phone says it happened', () => {
    expect(timeNote(step('2026-12-10T01:00:00Z', '2026-12-10T06:30:00Z'))).toMatch(/5 h 30 min after the time on the phone/)
  })

  it('flags a phone clock that is ahead of the server', () => {
    expect(timeNote(step('2026-12-12T01:00:00Z', '2026-12-10T01:00:00Z'))).toMatch(/ahead of the server/)
  })
})

describe('coverage', () => {
  it('is quiet when everything arrived, or the phone has not said', () => {
    expect(coverageNote({ phone: 3, server: 3, missing: 0 })).toBe('')
    expect(coverageNote({ phone: null, server: 3, missing: null })).toBe('')
  })

  it('is quiet when the server holds more than a phone that was wiped', () => {
    expect(coverageNote({ phone: 0, server: 5, missing: 0 })).toBe('')
  })

  it('warns when the phone has entries the server never got', () => {
    expect(coverageNote({ phone: 5, server: 3, missing: 2 })).toMatch(/2 of the 5 cash outs on the phone haven’t reached/)
    expect(coverageNote({ phone: 4, server: 3, missing: 1 })).toMatch(/1 of the 4 cash outs on the phone hasn’t reached/)
  })

  it('warns about this phone’s missing entries even when the account holds more from an older phone', () => {
    // The count alone (4 on the phone, 12 here) would have hidden this.
    expect(coverageNote({ phone: 4, server: 12, missing: 2 })).toMatch(/2 of the 4/)
  })
})
