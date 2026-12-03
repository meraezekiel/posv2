import { VAT_RATE, money } from './catalog';
import { SaleItem, SaleRecord, clockLabel, dateLabel, keptQty } from './sales';
import type { StoreProfile } from './settings';

export type Paper = '58' | '80';

/** Page width in points for the print service: 58 mm and 80 mm thermal rolls. */
export const PAPER_POINTS: Record<Paper, number> = { '58': 164, '80': 227 };
/** What the print head can actually reach on each roll. */
const PRINT_WIDTH_MM: Record<Paper, number> = { '58': 48, '80': 72 };

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function page(paper: Paper, body: string): string {
  const width = PRINT_WIDTH_MM[paper];
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt</title><style>
@page { size: ${width + 10}mm auto; margin: 4mm 5mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #000; background: #fff; font: 11px/1.35 'Courier New', monospace; }
.r { width: ${width}mm; margin: 0 auto; }
.c { text-align: center; }
.logo { display: block; max-width: 60%; max-height: 22mm; margin: 0 auto 4px; object-fit: contain; }
.name { font-size: 14px; font-weight: bold; }
.row { display: flex; justify-content: space-between; gap: 6px; }
.row span:first-child { flex: 1; min-width: 0; }
.big { font-size: 14px; font-weight: bold; }
.dim { color: #333; }
hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
</style></head><body><div class="r">${body}</div></body></html>`;
}

function header(store: StoreProfile, logo: string | null): string {
  return [
    logo ? `<img class="logo" src="${esc(logo)}" alt="">` : '',
    `<div class="c name">${esc(store.name || 'My store')}</div>`,
    store.address ? `<div class="c">${esc(store.address)}</div>` : '',
    store.phone ? `<div class="c">${esc(store.phone)}</div>` : '',
  ].join('');
}

const row = (left: string, right: string, cls = '') =>
  `<div class="row ${cls}"><span>${left}</span><span>${right}</span></div>`;

export type ReceiptInput = {
  store: StoreProfile;
  logo: string | null;
  sale: SaleRecord;
  itemPrice: (item: SaleItem) => number;
  itemName: (item: SaleItem) => string;
  vatEnabled: boolean;
  paper: Paper;
};

/** The printed and shared receipt: logo, store, every item, VAT, how it was paid. */
export function receiptHtml({ store, logo, sale, itemPrice, itemName, vatEnabled, paper }: ReceiptInput): string {
  const total = sale.items.reduce((n, i) => n + itemPrice(i) * keptQty(i), 0);
  const lines = sale.items
    .map((item) => {
      const price = itemPrice(item);
      const refunded = item.refunded
        ? row(`&nbsp;&nbsp;refunded ${item.refunded}`, `-${money(price * item.refunded)}`, 'dim')
        : '';
      return (
        `<div>${esc(itemName(item))}</div>` +
        row(`&nbsp;&nbsp;${item.qty} × ${money(price)}`, money(price * item.qty)) +
        refunded
      );
    })
    .join('');

  const vatable = total / (1 + VAT_RATE);
  const vat = vatEnabled
    ? row('VATable sales', money(vatable)) + row(`VAT ${Math.round(VAT_RATE * 100)}%`, money(total - vatable))
    : row('VAT', 'not VAT-registered', 'dim');

  const cashPart = Math.min(sale.cashPart ?? 0, total);
  const ref = sale.refNo ? row('GCash ref', esc(sale.refNo)) : '';
  const payment =
    sale.method === 'Cash'
      ? row('Cash', money(sale.tendered ?? total)) + row('Change', money(sale.change ?? 0))
      : sale.method === 'GCash'
        ? row('GCash', money(total)) + ref
        : sale.method === 'Split'
          ? row('Cash', money(cashPart)) + row('GCash', money(total - cashPart)) + ref
          : sale.method === 'Utang'
            ? row('Utang', money(total)) + row('Charged to', esc(sale.customerName ?? 'customer'))
            : row(esc(sale.method), money(total));

  const status =
    sale.status === 'Completed' ? '' : `<hr><div class="c big">${sale.status.toUpperCase()}</div>`;

  return page(
    paper,
    header(store, logo) +
      '<hr>' +
      row(`Sale ${esc(sale.no)}`, esc(clockLabel(sale.at))) +
      row(esc(dateLabel(sale.at)), `Cashier ${esc(sale.cashier)}`) +
      '<hr>' +
      lines +
      '<hr>' +
      row('TOTAL', money(total), 'big') +
      vat +
      '<hr>' +
      payment +
      status +
      '<hr><div class="c">Salamat po! Balik po kayo.</div><div class="c dim">This is not an official receipt.</div>',
  );
}

/** A short page to check the printer, paper width and logo. */
export function testPageHtml(store: StoreProfile, logo: string | null, paper: Paper, now: number): string {
  return page(
    paper,
    header(store, logo) +
      '<hr><div class="c big">Printer test</div>' +
      row('Paper', `${paper} mm`) +
      row(esc(dateLabel(now)), esc(clockLabel(now))) +
      '<hr><div>1234567890 ABCDEFGHIJ</div><div>If this fits on one line, the paper width is right.</div><hr>',
  );
}
