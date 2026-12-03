import { useCallback } from 'react';

import { OutputResult, imageDataUri, printHtml, sharePdf } from '@/domain/output';
import { PAPER_POINTS, receiptHtml, testPageHtml } from '@/domain/receipt';
import { usePosStore } from '@/store/pos-store';

/** What to tell the cashier after a print or share; null when the result speaks for itself. */
function resultMessage(result: OutputResult, kind: 'print' | 'share'): string | null {
  if (result === 'unavailable') return 'Sharing isn’t available on this phone';
  if (result === 'print-dialog' && kind === 'share') return 'Choose “Save as PDF” in the print window';
  if (result === 'done' && kind === 'print') return 'Sent to the printer';
  return null;
}

/**
 * Prints or shares a sale's receipt, and prints the printer test page.
 * `notify` is the screen's own toast, so the message shows where the person is.
 */
export function useReceiptOutput(notify: (message: string) => void) {
  const { store, sales, itemPrice, productName, vatEnabled, printer, setPrinter } = usePosStore();
  const paper = printer.paper;

  const buildReceipt = useCallback(
    async (no: string) => {
      const sale = sales.find((s) => s.no === no);
      if (!sale) return null;
      return receiptHtml({
        store,
        logo: await imageDataUri(store.logo),
        sale,
        itemPrice,
        itemName: (item) => item.name || productName(item.pid),
        vatEnabled,
        paper,
      });
    },
    [itemPrice, paper, productName, sales, store, vatEnabled],
  );

  const print = useCallback(
    async (no: string) => {
      try {
        const html = await buildReceipt(no);
        if (!html) return notify('That sale can’t be found');
        const message = resultMessage(await printHtml(html, PAPER_POINTS[paper]), 'print');
        if (message) notify(message);
      } catch {
        notify('Couldn’t print — check the printer is on and try again');
      }
    },
    [buildReceipt, notify, paper],
  );

  const share = useCallback(
    async (no: string) => {
      try {
        const html = await buildReceipt(no);
        if (!html) return notify('That sale can’t be found');
        const file = `receipt-${no.replace('#', '')}.pdf`;
        const message = resultMessage(await sharePdf(html, file, PAPER_POINTS[paper]), 'share');
        if (message) notify(message);
      } catch {
        notify('Couldn’t make the receipt file — try again');
      }
    },
    [buildReceipt, notify, paper],
  );

  const testPage = useCallback(async () => {
    try {
      const html = testPageHtml(store, await imageDataUri(store.logo), paper, Date.now());
      const result = await printHtml(html, PAPER_POINTS[paper]);
      // Remembered so Settings can say the printer has worked before.
      setPrinter({ testedAt: Date.now() });
      const message = resultMessage(result, 'print');
      if (message) notify(message);
    } catch {
      notify('Couldn’t print — check the printer is on and try again');
    }
  }, [notify, paper, setPrinter, store]);

  return { print, share, testPage };
}
