import { SaleItem, SaleRecord, clockLabel, dayKey, keptQty } from './sales';

/** Quotes a field when it has a comma, quote or line break, the way Excel and Sheets expect. */
function field(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const HEADER = [
  'Date',
  'Time',
  'Sale',
  'Status',
  'Cashier',
  'Payment',
  'GCash ref',
  'Customer',
  'Item',
  'Qty sold',
  'Qty refunded',
  'Unit price',
  'Line total',
];

/**
 * One row per item sold in the range, oldest first. "Line total" is what the
 * line still counts for: refunded units are taken off, and a voided sale counts
 * for nothing — so summing that column matches the Reports total.
 */
export function salesCsv(
  sales: SaleRecord[],
  from: string,
  to: string,
  itemPrice: (item: SaleItem) => number,
  itemName: (item: SaleItem) => string,
): { rows: number; text: string } {
  const inRange = sales
    .filter((s) => {
      const key = dayKey(s.at);
      return key >= from && key <= to;
    })
    .sort((a, b) => a.at - b.at);

  const lines = [HEADER.map(field).join(',')];
  inRange.forEach((sale) =>
    sale.items.forEach((item) => {
      const price = itemPrice(item);
      const counts = sale.status === 'Completed' ? keptQty(item) : 0;
      lines.push(
        [
          dayKey(sale.at),
          clockLabel(sale.at),
          sale.no,
          sale.status,
          sale.cashier,
          sale.method,
          sale.refNo ?? '',
          sale.customerName ?? '',
          itemName(item),
          item.qty,
          item.refunded ?? 0,
          price.toFixed(2),
          (price * counts).toFixed(2),
        ]
          .map(field)
          .join(','),
      );
    }),
  );
  // CRLF and a byte-order mark so Excel on Windows opens it with the right columns and text.
  return { rows: lines.length - 1, text: `﻿${lines.join('\r\n')}\r\n` };
}
