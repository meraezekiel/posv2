import { CashOut, cashOutEvents, wasEdited } from '@/domain/cashout';
import type { Product } from '@/domain/catalog';
import { SaleItem, SaleRecord } from '@/domain/sales';

/** A product as the dashboard's `products` table holds it. */
export type ProductRow = {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  price: number;
  cost: number | null;
  stock: number;
  low: number;
  quick: boolean;
};

export type SaleRow = {
  no: string;
  at: string;
  method: string;
  cashier: string;
  status: SaleRecord['status'];
  amount: number;
  cash_part: number;
  ref_no: string | null;
  customer_name: string | null;
  items: { pid: string; name: string; qty: number; refunded: number; price: number }[];
};

/** A cash out as the dashboard's `cash_outs` table holds it, with its whole audit trail. */
export type CashOutRow = {
  id: string;
  at: string;
  by_name: string;
  amount: number;
  reason: string;
  note: string | null;
  status: 'Recorded' | 'Edited' | 'Voided';
  voided_at: string | null;
  voided_by: string | null;
  events: { type: string; at: string; by: string; amount: number; reason: string; note?: string; why?: string }[];
};

const cents = (n: number) => Math.round(n * 100) / 100;

export function productRow(p: Product): ProductRow {
  return {
    id: p.id,
    name: p.name,
    category: p.category ?? null,
    unit: p.unit,
    price: cents(p.price),
    cost: p.cost != null ? cents(p.cost) : null,
    stock: Math.round(p.stock),
    low: Math.round(p.low),
    quick: !!p.quick,
  };
}

/** `amount` is what the sale still counts for, worked out the same way as on the phone. */
export function saleRow(
  sale: SaleRecord,
  amount: number,
  itemPrice: (item: SaleItem) => number,
  itemName: (item: SaleItem) => string,
): SaleRow {
  return {
    no: sale.no,
    at: new Date(sale.at).toISOString(),
    method: sale.method,
    cashier: sale.cashier,
    status: sale.status,
    amount: cents(amount),
    cash_part: cents(Math.min(sale.cashPart ?? 0, amount)),
    ref_no: sale.refNo ?? null,
    customer_name: sale.customerName ?? null,
    items: sale.items.map((i) => ({
      pid: i.pid,
      name: itemName(i),
      qty: i.qty,
      refunded: i.refunded ?? 0,
      price: cents(itemPrice(i)),
    })),
  };
}

export function cashOutRow(c: CashOut): CashOutRow {
  return {
    id: c.id,
    at: new Date(c.at).toISOString(),
    by_name: c.by,
    amount: cents(c.amount),
    reason: c.reason,
    note: c.note ?? null,
    status: c.voidedAt ? 'Voided' : wasEdited(c) ? 'Edited' : 'Recorded',
    voided_at: c.voidedAt ? new Date(c.voidedAt).toISOString() : null,
    voided_by: c.voidedBy ?? null,
    events: cashOutEvents(c).map((e) => ({
      type: e.type,
      at: new Date(e.at).toISOString(),
      by: e.by,
      amount: cents(e.amount),
      reason: e.reason,
      ...(e.note ? { note: e.note } : {}),
      ...(e.why ? { why: e.why } : {}),
    })),
  };
}

/** Cheap change detection: a row is re-sent only when this string changes. */
export function signature(row: object): string {
  return JSON.stringify(row);
}
