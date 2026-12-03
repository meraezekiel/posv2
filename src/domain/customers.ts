import type { SaleRecord } from './sales';

/**
 * Utang (store credit): the customers who buy on credit, and the payments
 * they make against their tab. A balance is never stored — it is worked out
 * from the Utang sales and the payments, so a void or refund corrects it.
 */
export type Customer = {
  id: string;
  name: string;
  phone?: string;
};

/** Money a customer paid back against their tab. */
export type UtangPayment = {
  id: string;
  customerId: string;
  amount: number;
  /** Epoch ms. */
  at: number;
  /** Who recorded it — always approved with the owner PIN. */
  by: string;
};

/** Sample customers for the demo data, matched by the sample Utang sales. */
export const SAMPLE_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Aling Rosa', phone: '0917 555 0142' },
  { id: 'c2', name: 'Mang Jun' },
];

/** Sales made before customers were recorded land on this tab. */
export const NO_CUSTOMER_ID = '';

export type CustomerBalance = {
  id: string;
  name: string;
  phone?: string;
  /** Utang sales still standing (voided and refunded parts excluded). */
  charged: number;
  paid: number;
  owed: number;
  /** Epoch ms of the latest Utang sale or payment, for sorting. */
  lastAt: number;
};

/**
 * Each customer's tab, worked out from the sales and payments. Utang sales
 * saved before customers existed are grouped under "No customer recorded".
 */
export function customerBalances(
  customers: Customer[],
  sales: SaleRecord[],
  payments: UtangPayment[],
  saleAmount: (sale: SaleRecord) => number,
): CustomerBalance[] {
  const rows = new Map<string, CustomerBalance>();
  const row = (id: string, name: string, phone?: string) => {
    let r = rows.get(id);
    if (!r) {
      r = { id, name, phone, charged: 0, paid: 0, owed: 0, lastAt: 0 };
      rows.set(id, r);
    }
    return r;
  };
  customers.forEach((c) => row(c.id, c.name, c.phone));
  sales.forEach((s) => {
    if (s.method !== 'Utang' || s.status === 'Voided') return;
    const id = s.customerId ?? NO_CUSTOMER_ID;
    const r = rows.get(id) ?? row(id, id ? (s.customerName ?? 'Customer') : 'No customer recorded');
    r.charged += saleAmount(s);
    r.lastAt = Math.max(r.lastAt, s.at);
  });
  payments.forEach((p) => {
    const r = rows.get(p.customerId) ?? row(p.customerId, 'Customer');
    r.paid += p.amount;
    r.lastAt = Math.max(r.lastAt, p.at);
  });
  return Array.from(rows.values()).map((r) => ({ ...r, owed: Math.max(0, r.charged - r.paid) }));
}
