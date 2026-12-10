import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import type { PinPurpose } from '@/components/PinSheet/implementation/PinSheet';

import { money } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';
import { useColors } from '@/theme/theme';

export function usePaymentHandler() {
  const color = useColors();
  const router = useRouter();
  const {
    count,
    subtotal,
    vat,
    total,
    vatEnabled,
    method,
    setMethod,
    tendered,
    splitCash,
    splitWallet,
    refNo,
    setRefNo,
    completeSale,
    overStock,
    role,
    customers,
    saleCustomerId,
  } = usePosStore();

  const [pinPurpose, setPinPurpose] = useState<PinPurpose>(null);
  const hasCustomer = customers.some((c) => c.id === saleCustomerId);

  const tenderedValue = Number(tendered || 0);
  const change = tenderedValue - total;
  const splitLeft = total - ((Number(splitCash) || 0) + (Number(splitWallet) || 0));
  /** Cash needs enough tendered; a split has to be fully covered with some cash. */
  const paymentOk =
    method === 'cash'
      ? tenderedValue >= total && total > 0
      : method === 'split'
        ? total > 0 && splitLeft <= 0.005 && (Number(splitCash) || 0) > 0
        : method === 'utang'
          ? hasCustomer
          : true;
  const canComplete = count > 0 && paymentOk;

  const finish = useCallback(() => {
    completeSale();
    router.replace('/sell/receipt');
  }, [completeSale, router]);

  const complete = useCallback(() => {
    if (!canComplete) return;
    // Selling past the shelf count: the owner sees the warning; a cashier needs the owner to allow it.
    if (overStock.length && role !== 'owner') {
      setPinPurpose('oversell');
      return;
    }
    finish();
  }, [canComplete, finish, overStock.length, role]);

  return {
    back: useCallback(() => router.back(), [router]),
    countLabel: count === 1 ? '1 item' : `${count} items`,
    vatLine: vatEnabled ? 'VAT incl. 12%' : 'No VAT',
    subtotalLabel: money(subtotal),
    vatLabel: money(vat),
    /** A store without VAT shows no VAT line at all. */
    showVat: vatEnabled,
    totalLabel: money(total),
    method,
    setMethod,
    tenderLabel: tendered ? money(tenderedValue) : '₱0.00',
    changeLabel: change >= 0 && tendered ? money(change) : '—',
    changeColor: change >= 0 && tendered ? color.accentPale : color.textFaint,
    refNo,
    setRefNo,
    showRef: method === 'wallet' || method === 'split',
    stockWarning: overStock.length
      ? {
          lines: overStock.map(
            (l) => `${l.name}: selling ${l.qty}, shelf shows ${Math.max(0, l.stock)}`,
          ),
          note:
            role === 'owner'
              ? 'The shelf count goes below zero until you add stock. Fix the count in Products if it’s wrong.'
              : 'The owner has to allow this with their PIN.',
        }
      : null,
    pinPurpose,
    cancelPin: useCallback(() => setPinPurpose(null), []),
    onPinSuccess: useCallback(() => {
      setPinPurpose(null);
      finish();
    }, [finish]),
    canComplete,
    completeLabel: canComplete
      ? `Complete sale · ${money(total)}`
      : count === 0
        ? 'Add an item first'
        : method === 'cash'
          ? 'Enter cash received'
          : method === 'split'
            ? 'Cover the full total across both'
            : method === 'utang'
              ? 'Pick who this is for'
              : 'Add an item first',
    complete,
  };
}
