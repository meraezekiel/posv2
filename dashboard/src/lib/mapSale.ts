import type { SaleItem, SaleRow } from './types'

/** A row of the app's `sales` table, exactly as the phone uploads it. */
export type DbSale = {
  no: string
  at: string
  method: string
  cashier: string
  status: 'Completed' | 'Voided' | 'Refunded'
  /** What the sale still counts for (refunded units taken off). A voided sale keeps its full amount here. */
  amount: number
  cash_part: number
  ref_no: string | null
  customer_name: string | null
  items: { pid: string; name: string; qty: number; refunded: number; price: number }[]
  updated_at?: string
}

const cents = (n: number) => Math.round(n * 100) / 100

/** Turns a database row into the shape the dashboard pages and stats use. */
export function toSaleRow(db: DbSale): SaleRow {
  const items: SaleItem[] = db.items.map((i) => ({
    pid: i.pid,
    name: i.name,
    qty: i.qty,
    price: i.price,
  }))
  const refunded: SaleItem[] = db.items
    .filter((i) => i.refunded > 0)
    .map((i) => ({ pid: i.pid, name: i.name, qty: i.refunded, price: i.price }))

  const total = cents(db.items.reduce((n, i) => n + i.price * i.qty, 0))
  const refundedAmount = cents(refunded.reduce((n, i) => n + i.qty * (i.price ?? 0), 0))
  // The phone leaves a voided sale's amount untouched, so it must not count here.
  const netTotal = db.status === 'Voided' ? 0 : cents(db.amount)
  const partly = db.status === 'Completed' && refundedAmount > 0

  return {
    id: db.no,
    owner_id: '',
    sale_no: db.no,
    sold_at: db.at,
    method: db.method,
    cashier: db.cashier,
    status: partly ? 'Partly refunded' : db.status,
    reason: null,
    total,
    net_total: netTotal,
    refunded_amount: db.status === 'Voided' ? 0 : refundedAmount,
    cash_part: db.method === 'Split' ? db.cash_part : null,
    items,
    refunded: refunded.length > 0 ? refunded : null,
    updated_at: db.updated_at ?? db.at,
    device_id: null,
  }
}
