import { useCallback, useMemo, useState } from 'react';

import { Product, money } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';

type Args = {
  /** A typed barcode goes through the same path as a scanned one. */
  onCode: (code: string) => void;
};

const MAX_RESULTS = 8;
/** Anything all-digit and this long is treated as a barcode, not a name. */
const BARCODE_RE = /^\d{6,}$/;

export function useProductSearchHandler({ onCode }: Args) {
  const { products, addProductToCart } = usePosStore();
  const [query, setQuery] = useState('');

  const trimmed = query.trim();
  const needle = trimmed.toLowerCase();
  const isBarcode = BARCODE_RE.test(trimmed);

  const matches = useMemo(
    () =>
      needle
        ? products
            .filter((p) => p.name.toLowerCase().includes(needle) || (!!p.barcode && p.barcode.includes(needle)))
            .slice(0, MAX_RESULTS)
        : [],
    [needle, products],
  );

  const add = useCallback(
    (product: Product) => {
      addProductToCart(product);
      setQuery('');
    },
    [addProductToCart],
  );

  /** Enter: an exact barcode adds it, an unknown barcode offers a quick add, one match adds it. */
  const submit = useCallback(() => {
    if (!trimmed) return;
    const exact = products.find((p) => !!p.barcode && p.barcode === trimmed);
    if (exact) {
      add(exact);
      return;
    }
    if (matches.length === 1) {
      add(matches[0]);
      return;
    }
    if (isBarcode && !matches.length) {
      onCode(trimmed);
      setQuery('');
    }
  }, [add, isBarcode, matches, onCode, products, trimmed]);

  return {
    query,
    setQuery,
    clear: useCallback(() => setQuery(''), []),
    hasQuery: !!trimmed,
    results: matches.map((p) => ({
      id: p.id,
      name: p.name,
      price: money(p.price),
      detail: p.quick ? 'quick item' : `${p.stock} ${p.unit} in stock`,
      add: () => add(p),
    })),
    emptyNote: !trimmed || matches.length
      ? null
      : isBarcode
        ? `No product has barcode ${trimmed}.`
        : `No product matches “${trimmed}”.`,
    /** Unknown barcode: open the same "add as new product" sheet a scan would. */
    addAsNew: isBarcode && !matches.length ? () => submit() : null,
    submit,
  };
}
