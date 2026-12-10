import { describe, expect, it } from 'vitest'
import { percentChange, seriesByBucket, summarize, topServices } from '../stats'
import type { SaleRow } from '../types'

const sale = (over: Partial<SaleRow>): SaleRow => ({
  id: 'x',
  owner_id: 'o',
  sale_no: '#1042',
  sold_at: '2026-11-17T02:00:00Z',
  method: 'Cash',
  cashier: 'A',
  status: 'Completed',
  reason: null,
  total: 0,
  net_total: 0,
  refunded_amount: 0,
  cash_part: null,
  items: [],
  refunded: null,
  updated_at: '2026-11-17T02:00:00Z',
  device_id: 'd',
  ...over,
})

describe('summarize', () => {
  it('counts only sales worth something', () => {
    const rows = [
      sale({ total: 78, net_total: 78 }),
      sale({ status: 'Voided', total: 40, net_total: 0 }),
      sale({ status: 'Partly refunded', total: 70, net_total: 58, refunded_amount: 12 }),
    ]
    expect(summarize(rows)).toEqual({ total: 136, count: 2, average: 68 })
    expect(summarize([])).toEqual({ total: 0, count: 0, average: 0 })
  })
})

describe('percentChange', () => {
  it('computes and guards zero', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(10, 0)).toBeNull()
  })
})

describe('seriesByBucket', () => {
  const from = new Date('2026-11-16T16:00:00Z') // Nov 17 Manila
  const to = new Date('2026-11-19T16:00:00Z') // exclusive: through Nov 19
  it('zero-fills days', () => {
    const rows = [
      sale({ sold_at: '2026-11-17T02:00:00Z', net_total: 10 }),
      sale({ sold_at: '2026-11-19T02:00:00Z', net_total: 5 }),
    ]
    expect(seriesByBucket(rows, from, to, 'day')).toEqual([
      { label: '2026-11-17', total: 10 },
      { label: '2026-11-18', total: 0 },
      { label: '2026-11-19', total: 5 },
    ])
  })
  it('weeks start Monday', () => {
    // Sun Nov 15 and Mon Nov 16, 2026 fall in different weeks
    const rows = [
      sale({ sold_at: '2026-11-15T02:00:00Z', net_total: 1 }),
      sale({ sold_at: '2026-11-16T02:00:00Z', net_total: 2 }),
    ]
    const s = seriesByBucket(rows, new Date('2026-11-14T16:00:00Z'), new Date('2026-11-17T16:00:00Z'), 'week')
    expect(s).toEqual([
      { label: '2026-11-09', total: 1 },
      { label: '2026-11-16', total: 2 },
    ])
  })
  it('months', () => {
    const s = seriesByBucket([], new Date('2026-10-30T16:00:00Z'), new Date('2026-11-30T16:00:00Z'), 'month')
    expect(s.map((p) => p.label)).toEqual(['2026-10', '2026-11'])
  })
})

describe('topServices', () => {
  it('uses kept quantities and skips voided sales', () => {
    const rows = [
      sale({
        net_total: 6,
        items: [{ pid: 'p1', name: 'Print B&W', qty: 3, price: 3 }],
        refunded: [{ pid: 'p1', name: 'Print B&W', qty: 1, price: 3 }],
        status: 'Partly refunded',
      }),
      sale({ status: 'Voided', items: [{ pid: 'p1', name: 'Print B&W', qty: 5, price: 3 }] }),
    ]
    expect(topServices(rows)).toEqual([{ name: 'Print B&W', qty: 2, amount: 6 }])
  })
  it('sorts by amount and honors limit', () => {
    const rows = [
      sale({
        net_total: 1,
        items: [
          { pid: 'a', name: 'A', qty: 1, price: 1 },
          { pid: 'b', name: 'B', qty: 1, price: 9 },
        ],
      }),
    ]
    expect(topServices(rows, 1)).toEqual([{ name: 'B', qty: 1, amount: 9 }])
  })
})
