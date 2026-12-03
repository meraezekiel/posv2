import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { money } from '@/domain/catalog';
import { SaleRecord, clockLabel, dayLabel, daysAgo, keptQty } from '@/domain/sales';
import { useReceiptOutput } from '@/hooks/use-receipt-output';
import { usePosStore } from '@/store/pos-store';

import type { PinPurpose } from '@/components/PinSheet/implementation/PinSheet';

/** How the sale was paid, with the GCash reference or the customer it was charged to. */
function payLine(sale: SaleRecord, amount: number): string {
  const ref = sale.refNo ? ` · ref ${sale.refNo}` : '';
  switch (sale.method) {
    case 'Cash':
      return 'Paid by Cash · change given at the counter';
    case 'GCash':
      return `Paid by GCash${ref || ' · no reference recorded'}`;
    case 'Split': {
      const cash = Math.min(sale.cashPart ?? 0, amount);
      return `Paid by Split · ${money(cash)} cash + ${money(amount - cash)} GCash${ref}`;
    }
    case 'Utang':
      return `On ${sale.customerName ? `${sale.customerName}’s` : 'a customer’s'} tab · Utang`;
    default:
      return `Paid by ${sale.method}`;
  }
}

export function useSaleDetailHandler() {
  const router = useRouter();
  const { no } = useLocalSearchParams<{ no?: string }>();
  const { sales, saleAmount, itemPrice, productName, role, voidSale, showGlobalToast, today } =
    usePosStore();

  const { print, share } = useReceiptOutput(showGlobalToast);
  const [pinPurpose, setPinPurpose] = useState<PinPurpose>(null);
  const [voidOpen, setVoidOpen] = useState(false);

  const sale = useMemo(() => sales.find((s) => s.no === no) ?? null, [no, sales]);

  const items = useMemo(
    () =>
      sale?.items.map((item) => ({
        key: item.pid,
        qty: item.qty,
        name: item.name || productName(item.pid),
        // The line total is what is still sold; refunded units are named under it.
        total: money(itemPrice(item) * keptQty(item)),
        note: item.refunded ? `${item.refunded} refunded · ${money(itemPrice(item) * item.refunded)}` : null,
      })) ?? [],
    [itemPrice, productName, sale],
  );

  /** Calendar days since the sale — 0 while it is still the same day. */
  const age = sale ? daysAgo(sale.at, today) : 0;

  /** Voids are same-day and owner-only; older sales go the refund route. */
  const canVoid = !!sale && sale.status === 'Completed' && age === 0 && role === 'owner';

  const lockNote =
    sale && sale.status === 'Completed' && age !== 0
      ? 'Only same-day sales can be voided. Older sales need a refund from the web dashboard.'
      : role === 'cashier' && sale && sale.status === 'Completed'
        ? 'Voids and refunds need the owner’s PIN.'
        : null;

  const askPin = useCallback(
    (purpose: Exclude<PinPurpose, null>) => {
      if (role === 'cashier') {
        showGlobalToast('Cashiers can’t do this — ask the owner');
        return;
      }
      setPinPurpose(purpose);
    },
    [role, showGlobalToast],
  );

  const onPinSuccess = useCallback(
    (purpose: Exclude<PinPurpose, null>) => {
      setPinPurpose(null);
      if (purpose === 'void') setVoidOpen(true);
      else router.push({ pathname: '/sales/refund', params: { no: sale?.no ?? '' } });
    },
    [router, sale],
  );

  const confirmVoid = useCallback(
    (reason: string) => {
      if (!sale) return;
      voidSale(sale.no, reason);
      setVoidOpen(false);
      showGlobalToast(`Sale ${sale.no} voided · stock returned`);
    },
    [sale, showGlobalToast, voidSale],
  );

  return {
    back: useCallback(() => router.back(), [router]),
    sale,
    status: sale?.status ?? '',
    voidedish: !!sale && sale.status !== 'Completed',
    meta: sale
      ? `${dayLabel(age)} · ${clockLabel(sale.at)} · ${sale.method} · cashier ${sale.cashier}`
      : '',
    items,
    total: money(sale ? saleAmount(sale) : 0),
    payLine: sale ? payLine(sale, saleAmount(sale)) : '',
    reason: sale?.reason ?? null,
    canVoid,
    lockNote,
    askVoid: useCallback(() => askPin('void'), [askPin]),
    askRefund: useCallback(() => askPin('refund'), [askPin]),
    print: useCallback(() => sale && void print(sale.no), [print, sale]),
    share: useCallback(() => sale && void share(sale.no), [sale, share]),
    pinPurpose,
    cancelPin: useCallback(() => setPinPurpose(null), []),
    onPinSuccess,
    voidOpen,
    cancelVoid: useCallback(() => setVoidOpen(false), []),
    confirmVoid,
  };
}
