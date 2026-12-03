import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { money } from '@/domain/catalog';
import { REFUND_REASONS, keptQty } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

export function useRefundSaleHandler() {
  const router = useRouter();
  const { no } = useLocalSearchParams<{ no?: string }>();
  const { sales, itemPrice, productName, refundSale, showGlobalToast } = usePosStore();

  /** Units picked per line; 0 or missing means the line isn't being refunded. */
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<string | null>(null);

  const sale = useMemo(() => sales.find((s) => s.no === no) ?? null, [no, sales]);

  const items = useMemo(
    () =>
      sale?.items.map((item) => {
        const left = keptQty(item);
        const qty = Math.min(picked[item.pid] ?? 0, left);
        const set = (next: number) =>
          setPicked((prev) => ({ ...prev, [item.pid]: Math.max(0, Math.min(left, next)) }));
        return {
          key: item.pid,
          name: item.name || productName(item.pid),
          // Already-refunded units stay visible so nobody tries to refund them again.
          detail: item.refunded
            ? `${item.qty} sold · ${item.refunded} already refunded`
            : `${item.qty} sold · ${money(itemPrice(item))} each`,
          left,
          qty,
          total: money(itemPrice(item) * qty),
          selected: qty > 0,
          disabled: left === 0,
          // Tapping the row picks everything left on it, or clears it.
          toggle: () => set(qty > 0 ? 0 : left),
          inc: () => set(qty + 1),
          dec: () => set(qty - 1),
          canStep: left > 1,
        };
      }) ?? [],
    [itemPrice, picked, productName, sale],
  );

  const picks = useMemo(
    () => items.filter((i) => i.qty > 0).map((i) => ({ pid: i.key, qty: i.qty })),
    [items],
  );
  const amount = useMemo(
    () =>
      sale
        ? picks.reduce((n, p) => {
            const item = sale.items.find((i) => i.pid === p.pid);
            return item ? n + itemPrice(item) * p.qty : n;
          }, 0)
        : 0,
    [itemPrice, picks, sale],
  );

  const canRefund = amount > 0 && !!reason;

  const doRefund = useCallback(() => {
    if (!sale || !canRefund || !reason) return;
    const refunded = refundSale(sale.no, picks, reason);
    showGlobalToast(`Refunded ${money(refunded)} · stock returned`);
    router.back();
  }, [canRefund, picks, reason, refundSale, router, sale, showGlobalToast]);

  return {
    cancel: useCallback(() => router.back(), [router]),
    saleNo: sale?.no ?? '',
    items,
    reasons: REFUND_REASONS.map((r) => ({ key: r, label: r })),
    reason,
    setReason,
    canRefund,
    refundLabel:
      amount > 0
        ? reason
          ? `Refund ${money(amount)}`
          : 'Pick a reason first'
        : 'Choose the items to refund',
    doRefund,
  };
}
