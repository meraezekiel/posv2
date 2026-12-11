import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { money, plural } from '@/domain/catalog';
import { salesCsv } from '@/domain/csv';
import { customerBalances } from '@/domain/customers';
import { shareTextFile } from '@/domain/output';
import { dayKey, keyLabel, keyToMs } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useDrawer } from '@/store/use-drawer';
import { useCloudSync } from '@/cloud/cloud-sync';
import { cashOutSyncNote } from '@/cloud/cash-out-note';

import { useReportTotalsHandler } from './handler/useReportTotalsHandler';

/** Preset ranges, in days counting today. */
const PRESETS: Record<string, number> = { Today: 1, '7 days': 7, '30 days': 30 };

/** The YYYY-MM-DD `n - 1` days before `today`, by calendar so daylight saving can't skew it. */
function daysBefore(today: string, n: number): string {
  const d = new Date(keyToMs(today));
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1)).getTime());
}

export function useReportsHandler() {
  const router = useRouter();
  const {
    products,
    dayClosed,
    showGlobalToast,
    customers,
    sales,
    utangPayments,
    saleAmount,
    itemPrice,
    productName,
    today,
  } = usePosStore();
  const { outToday } = useDrawer();
  const cloud = useCloudSync();
  const [range, setRange] = useState('Today');
  /** The custom range, once one has been picked. */
  const [custom, setCustom] = useState<{ from: string; to: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Presets follow today, so a phone left open overnight moves on with the date.
  const { from, to } =
    range === 'Custom' && custom ? custom : { from: daysBefore(today, PRESETS[range] ?? 1), to: today };

  const { total, stats, bestSellers, byMethod } = useReportTotalsHandler(from, to);

  const lowList = useMemo(
    () => products.filter((p) => !p.quick && p.stock <= p.low),
    [products],
  );

  /** Utang owed is a running balance, not tied to the range picked above. */
  const owing = useMemo(
    () => customerBalances(customers, sales, utangPayments, saleAmount).filter((b) => b.owed > 0.005),
    [customers, saleAmount, sales, utangPayments],
  );

  const customLabel =
    custom && custom.from === custom.to
      ? keyLabel(custom.from, today)
      : custom
        ? `${keyLabel(custom.from, today)} – ${keyLabel(custom.to, today)}`
        : 'Custom';

  const onSelectRange = useCallback((key: string) => {
    // Custom always opens the calendar, so a picked range can be changed.
    if (key === 'Custom') setPicking(true);
    else setRange(key);
  }, []);

  const applyCustom = useCallback((nextFrom: string, nextTo: string) => {
    setCustom({ from: nextFrom, to: nextTo });
    setRange('Custom');
    setPicking(false);
  }, []);

  const exportCsv = useCallback(async () => {
    if (exporting) return;
    const { rows, text } = salesCsv(sales, from, to, itemPrice, (item) => item.name || productName(item.pid));
    if (!rows) {
      showGlobalToast('No sales in this range to export');
      return;
    }
    setExporting(true);
    try {
      const fileName = from === to ? `sales-${from}.csv` : `sales-${from}-to-${to}.csv`;
      const result = await shareTextFile(fileName, text, 'text/csv');
      showGlobalToast(
        result === 'unavailable'
          ? 'Sharing files isn’t available on this phone'
          : result === 'downloaded'
            ? `${fileName} downloaded · ${rows} rows`
            : `${rows} rows ready to share`,
      );
    } catch {
      showGlobalToast('Couldn’t make the CSV — try again');
    } finally {
      setExporting(false);
    }
  }, [exporting, from, itemPrice, productName, sales, showGlobalToast, to]);

  return {
    ranges: [
      { key: 'Today', label: 'Today' },
      { key: '7 days', label: '7 days' },
      { key: '30 days', label: '30 days' },
      { key: 'Custom', label: range === 'Custom' ? customLabel : 'Custom' },
    ],
    range,
    setRange: onSelectRange,
    rangeLabel:
      range === 'Today' ? 'Today at a glance' : range === 'Custom' ? customLabel : `Last ${range}`,
    total: money(total),
    stats,
    bestSellers,
    byMethod,
    lowCount: plural(lowList.length, 'item'),
    lowList: lowList.map((p) => ({ name: p.name, left: `${p.stock} left` })),
    utangOwed: money(owing.reduce((n, b) => n + b.owed, 0)),
    utangSub: owing.length
      ? `${owing.length} ${owing.length === 1 ? 'customer' : 'customers'} with a balance`
      : 'Nobody owes the store',
    goUtang: useCallback(() => router.push('/reports/utang'), [router]),
    /** Cash the owner took out of the drawer today; empty until there is one. */
    cashOutToday: outToday > 0 ? `−${money(outToday)}` : '',
    cashOutSyncNote: cashOutSyncNote(cloud.cashOutsBehind, cloud.cashOutIssue),
    goCashOuts: useCallback(() => router.push('/reports/cash-outs'), [router]),
    eodCta: dayClosed ? 'Day closed · view summary' : 'End of day · cash count',
    goEod: useCallback(() => router.push('/reports/end-of-day'), [router]),
    exportCsv: () => void exportCsv(),
    exporting,
    picker: {
      visible: picking,
      today,
      from: custom?.from ?? daysBefore(today, 7),
      to: custom?.to ?? today,
      onApply: applyCustom,
      onCancel: () => setPicking(false),
    },
  };
}
