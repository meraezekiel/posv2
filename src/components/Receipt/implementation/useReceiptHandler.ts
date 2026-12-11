import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { money } from '@/domain/catalog';
import { useReceiptOutput } from '@/hooks/use-receipt-output';
import { usePosStore } from '@/store/pos-store';

export function useReceiptHandler() {
  const router = useRouter();
  const { sale, toast, showToast, startNewSale, printer } = usePosStore();
  const { print, share } = useReceiptOutput(showToast);

  const newSale = useCallback(() => {
    startNewSale();
    // Back to the Sell screen already in the stack; replace() stacked another one per sale.
    if (router.canGoBack()) router.back();
    else router.replace('/sell');
  }, [router, startNewSale]);

  // Auto-print sends each receipt to the printer as soon as the sale completes.
  const autoPrinted = useRef<string | null>(null);
  useEffect(() => {
    if (!sale || !printer.auto || autoPrinted.current === sale.no) return;
    autoPrinted.current = sale.no;
    void print(sale.no);
  }, [print, printer.auto, sale]);

  return {
    saleNo: sale ? sale.no : '#—',
    saleMethod: sale ? sale.method : '',
    totalLabel: money(sale ? sale.total : 0),
    changeLabel: money(sale ? sale.change : 0),
    printReceipt: useCallback(() => sale && void print(sale.no), [print, sale]),
    shareReceipt: useCallback(() => sale && void share(sale.no), [sale, share]),
    newSale,
    toast,
  };
}
