import { describe, expect, it } from 'vitest'
import { toSaleRow, type DbSale } from '../mapSale'

const db = (over: Partial<DbSale>): DbSale => ({
  no: '#1041',
  at: '2026-12-10T05:00:00Z',
  method: 'Cash',
  cashier: 'Ana',
  status: 'Completed',
  amount: 100,
  cash_part: 0,
  ref_no: null,
  customer_name: null,
  items: [{ pid: 'p1', name: 'Rice', qty: 2, refunded: 0, price: 50 }],
  ...over,
})

describe('toSaleRow', () => {
  it('maps a plain completed sale', () => {
    const r = toSaleRow(db({}))
    expect(r).toMatchObject({ id: '#1041', sale_no: '#1041', status: 'Completed', total: 100, net_total: 100 })
    expect(r.refunded).toBeNull()
  })

  it('shows a partly refunded sale with what was given back', () => {
    const r = toSaleRow(db({ amount: 50, items: [{ pid: 'p1', name: 'Rice', qty: 2, refunded: 1, price: 50 }] }))
    expect(r.status).toBe('Partly refunded')
    expect(r).toMatchObject({ total: 100, net_total: 50, refunded_amount: 50 })
    expect(r.refunded).toEqual([{ pid: 'p1', name: 'Rice', qty: 1, price: 50 }])
  })

  it('never counts a voided sale, even though the phone keeps its amount', () => {
    const r = toSaleRow(db({ status: 'Voided', amount: 100 }))
    expect(r.status).toBe('Voided')
    expect(r.net_total).toBe(0)
  })

  it('keeps a fully refunded sale as Refunded with nothing counted', () => {
    const r = toSaleRow(
      db({ status: 'Refunded', amount: 0, items: [{ pid: 'p1', name: 'Rice', qty: 2, refunded: 2, price: 50 }] }),
    )
    expect(r.status).toBe('Refunded')
    expect(r.net_total).toBe(0)
  })

  it('only reports the cash part for split payments', () => {
    expect(toSaleRow(db({ method: 'Split', cash_part: 40 })).cash_part).toBe(40)
    expect(toSaleRow(db({ method: 'Cash', cash_part: 0 })).cash_part).toBeNull()
  })
})
