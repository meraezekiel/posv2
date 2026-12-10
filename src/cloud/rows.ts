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

/** Cheap change detection: a row is re-sent only when this string changes. */
export function signature(row: object): string {
  return JSON.stringify(row);
}
