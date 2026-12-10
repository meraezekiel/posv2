import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';

import { usePosStore } from '@/store/pos-store';

/**
 * Turns barcode reads into cart lines.
 *
 * A read looks the product up by barcode; an unknown code opens the
 * "add as new product" sheet.
 */
export function useScanSessionHandler() {
  const { addProductToCart, findByBarcode } = usePosStore();
  const [unknownCode, setUnknownCode] = useState<string | null>(null);

  const acceptProductCode = useCallback(
    (code: string) => {
      const product = findByBarcode(code);
      if (product) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        addProductToCart(product);
        return;
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setUnknownCode(code);
    },
    [addProductToCart, findByBarcode],
  );

  const onDetected = useCallback(
    (code: string) => {
      // One sheet at a time — ignore reads while the unknown-code sheet is up.
      if (unknownCode) return;
      acceptProductCode(code);
    },
    [acceptProductCode, unknownCode],
  );

  return {
    unknownCode,
    onDetected,
    dismissUnknown: useCallback(() => setUnknownCode(null), []),
  };
}
