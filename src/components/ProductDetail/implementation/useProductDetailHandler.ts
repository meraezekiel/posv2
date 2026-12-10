import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { money } from '@/domain/catalog';
import { clockLabel, dayLabel, daysAgo, keptQty } from '@/domain/sales';
import { productHistory } from '@/domain/stock';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';
import { useColors } from '@/theme/theme';

type StockMove = { key: string; delta: string; label: string; when: string; color: string };

/** The newest lines shown; the starting count is always kept at the bottom. */
const HISTORY_LINES = 30;

export function useProductDetailHandler() {
  const color = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { products, sales, stockMoves, deleteProduct, showGlobalToast, today } = usePosStore();
  const { askConfirm } = useUiStore();

  const product = useMemo(() => products.find((p) => p.id === id) ?? null, [id, products]);

  const sold = useMemo(
    () =>
      product
        ? sales
            .filter((s) => s.status === 'Completed')
            .reduce(
              (n, s) => n + s.items.filter((i) => i.pid === product.id).reduce((m, i) => m + keptQty(i), 0),
              0,
            )
        : 0,
    [product, sales],
  );

  /** Real history: sales, stock-ins, adjustments and returns, newest first. */
  const history = useMemo(() => {
    // Quick items aren't counted on a shelf, so they have no stock history.
    if (!product || product.quick) return { moves: [] as StockMove[], more: 0 };
    const entries = productHistory(product, sales, stockMoves);
    const opening = entries.find((e) => e.at == null);
    const dated = entries.filter((e) => e.at != null);
    const shown = dated.slice(0, HISTORY_LINES).concat(opening ? [opening] : []);
    return {
      moves: shown.map((e) => ({
        key: e.key,
        delta: `${e.delta > 0 ? '+' : '−'}${Math.abs(e.delta)}`,
        label: e.label,
        when: e.at == null ? 'when added' : `${dayLabel(daysAgo(e.at, today)).toLowerCase()} ${clockLabel(e.at)}`,
        color: e.delta > 0 ? color.accentSoft : color.textDim,
      })),
      more: Math.max(0, dated.length - HISTORY_LINES),
    };
  }, [color, product, sales, stockMoves, today]);

  const remove = useCallback(() => {
    if (!product) return;
    askConfirm({
      title: `Delete ${product.name}?`,
      body: 'It disappears from the product list but stays on past sales and reports.',
      label: 'Delete product',
      action: () => {
        deleteProduct(product.id);
        showGlobalToast('Product deleted');
        router.back();
      },
    });
  }, [askConfirm, deleteProduct, product, router, showGlobalToast]);

  return {
    back: useCallback(() => router.back(), [router]),
    name: product?.name ?? '',
    photo: product?.photo,
    price: money(product?.price ?? 0),
    costLine:
      product && product.cost != null
        ? `Cost ${money(product.cost)} · margin ${money(product.price - product.cost)} per ${product.unit}`
        : 'No cost entered — add one on the next stock-in to track profit',
    barcode: product?.barcode ? product.barcode : product?.quick ? 'No barcode · not counted' : 'No barcode',
    stats: product
      ? [
          {
            value: `${product.stock} ${product.unit}`,
            label: 'on hand',
            color: product.stock <= product.low ? color.accentSoft : color.text,
          },
          { value: String(sold), label: 'sold, last 30 days', color: color.text },
          { value: `${product.low} ${product.unit}`, label: 'low-stock alert', color: color.text },
        ]
      : [],
    moves: history.moves,
    historyNote: product?.quick
      ? 'Quick items are sold without a shelf count, so there is no stock history.'
      : history.more
        ? `Showing the latest ${HISTORY_LINES} · ${history.more} older not shown`
        : history.moves.length
          ? null
          : 'Nothing has moved yet.',
    edit: useCallback(
      () => product && router.push({ pathname: '/products/form', params: { id: product.id } }),
      [product, router],
    ),
    stockIn: useCallback(
      () => product && router.push({ pathname: '/products/stock', params: { id: product.id, mode: 'in' } }),
      [product, router],
    ),
    adjust: useCallback(
      () =>
        product && router.push({ pathname: '/products/stock', params: { id: product.id, mode: 'adjust' } }),
      [product, router],
    ),
    remove,
  };
}
