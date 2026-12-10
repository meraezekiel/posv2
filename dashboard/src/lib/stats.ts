import { addDays, manilaDay, startOfManilaDay } from './ranges'
import type { SaleItem, SaleRow } from './types'

export type { SaleRow, SaleItem } from './types'
export { manilaDay } from './ranges'

const counted = (r: SaleRow) => r.status === 'Completed' || r.status === 'Partly refunded'

export function summarize(rows: SaleRow[]): { total: number; count: number; average: number } {
  const total = rows.reduce((sum, r) => sum + r.net_total, 0)
  const count = rows.filter((r) => r.net_total > 0).length
  return { total, count, average: count === 0 ? 0 : total / count }
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

function bucketLabel(day: string, bucket: 'day' | 'week' | 'month'): string {
  if (bucket === 'day') return day
  if (bucket === 'month') return day.slice(0, 7)
  const [y, m, d] = day.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return addDays(day, -((dow + 6) % 7)) // back to Monday
}

export function seriesByBucket(
  rows: SaleRow[],
  from: Date,
  to: Date,
  bucket: 'day' | 'week' | 'month',
): { label: string; total: number }[] {
  const totals = new Map<string, number>()
  const lastDay = manilaDay(new Date(to.getTime() - 1))
  for (let day = manilaDay(from); day <= lastDay; day = addDays(day, 1)) {
    totals.set(bucketLabel(day, bucket), 0)
  }
  for (const r of rows) {
    const t = new Date(r.sold_at).getTime()
    if (t < from.getTime() || t >= to.getTime()) continue
    const label = bucketLabel(manilaDay(r.sold_at), bucket)
    totals.set(label, (totals.get(label) ?? 0) + r.net_total)
  }
  return [...totals.entries()].map(([label, total]) => ({ label, total }))
}

function keptItems(row: SaleRow): SaleItem[] {
  const refundedQty = new Map<string, number>()
  for (const r of row.refunded ?? []) {
    refundedQty.set(r.pid, (refundedQty.get(r.pid) ?? 0) + r.qty)
  }
  return row.items.map((it) => {
    const gone = refundedQty.get(it.pid) ?? 0
    const take = Math.min(gone, it.qty)
    refundedQty.set(it.pid, gone - take)
    return { ...it, qty: it.qty - take }
  })
}

export function topServices(
  rows: SaleRow[],
  limit = 10,
): { name: string; qty: number; amount: number }[] {
  const byName = new Map<string, { name: string; qty: number; amount: number }>()
  for (const row of rows) {
    if (!counted(row)) continue
    for (const it of keptItems(row)) {
      if (it.qty <= 0) continue
      const name = it.name ?? it.pid
      const entry = byName.get(name) ?? { name, qty: 0, amount: 0 }
      entry.qty += it.qty
      entry.amount += it.qty * (it.price ?? 0)
      byName.set(name, entry)
    }
  }
  return [...byName.values()].sort((a, b) => b.amount - a.amount).slice(0, limit)
}

export { startOfManilaDay }
