import { useCallback } from 'react';

import { CartLine, money } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';

export function useCartLineRowHandler(line: CartLine) {
  const { incLine, decLine, overStock } = usePosStore();
  const over = overStock.find((o) => o.id === line.id);

  return {
    unitLine: `${money(line.price)} × ${line.qty} ${line.unit}`,
    total: money(line.price * line.qty),
    stockNote: over ? `Only ${Math.max(0, over.stock)} on the shelf` : null,
    inc: useCallback(() => incLine(line.id), [incLine, line.id]),
    dec: useCallback(() => decLine(line.id), [decLine, line.id]),
  };
}
