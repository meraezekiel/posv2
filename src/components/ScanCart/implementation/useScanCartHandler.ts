import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';

import { money } from '@/domain/catalog';
import { clockLabel } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';
import { useDrawer } from '@/store/use-drawer';

import { useCashOutActions } from '../../CashOutFlow/implementation/useCashOutActions';
import { useScanSessionHandler } from './handler/useScanSessionHandler';

/** Share of the Sell area the viewfinder takes, per the design brief (35–45%). */
const CAMERA_RATIO = 0.42;

export function useScanCartHandler() {
  const router = useRouter();
  const { cart, count, clearCart, holdCart, showGlobalToast, todayClose, role } = usePosStore();
  const { outToday } = useDrawer();
  const cashOut = useCashOutActions();
  const { askConfirm } = useUiStore();
  const [cameraVisible, setCameraVisible] = useState(true);
  const [areaHeight, setAreaHeight] = useState(0);
  const [openLineId, setOpenLineId] = useState<string | null>(null);
  const { unknownCode, onDetected, dismissUnknown } = useScanSessionHandler();

  const onContentLayout = useCallback((e: LayoutChangeEvent) => {
    setAreaHeight(e.nativeEvent.layout.height);
  }, []);

  const addUnknownAsNew = useCallback(
    (code: string) => {
      dismissUnknown();
      router.push({ pathname: '/sell/quick-add', params: { barcode: code, addToCart: '1' } });
    },
    [dismissUnknown, router],
  );

  return {
    cart,
    cartEmpty: cart.length === 0,
    countLabel: count === 1 ? '1 item' : `${count} items`,
    cameraVisible,
    // Falls back to a sane height for the first frame, before layout lands.
    cameraHeight: Math.round((areaHeight || 640) * CAMERA_RATIO),
    onContentLayout,
    onDetected,
    hideCamera: useCallback(() => setCameraVisible(false), []),
    showCamera: useCallback(() => setCameraVisible(true), []),
    // Clearing a cart is easy to regret, so it asks first and offers Hold.
    askClear: useCallback(() => {
      if (!cart.length) return;
      askConfirm({
        title: 'Clear the cart?',
        body: `${count === 1 ? '1 item' : `${count} items`} will be removed. Hold the sale instead if the customer is coming back.`,
        label: 'Clear cart',
        action: clearCart,
      });
    }, [askConfirm, cart.length, clearCart, count]),
    holdSale: useCallback(() => {
      showGlobalToast(
        holdCart() ? 'Sale held — serve the next customer' : 'Nothing in the cart to hold',
      );
    }, [holdCart, showGlobalToast]),
    /** Owner only: a cashier never sees the button. */
    canCashOut: role === 'owner',
    askCashOut: cashOut.startNew,
    cashOutFlow: cashOut.flow,
    closeCashOut: cashOut.close,
    /** Shown to everyone, cashiers included, the moment a cash out is recorded. */
    cashOutChip: outToday > 0 ? `Cash out today · ${money(outToday)}` : '',
    // The Sell stack's own copy, so Back returns here and the Reports tab is left alone.
    openCashOuts: useCallback(() => router.push('/sell/cash-outs'), [router]),
    unknownCode,
    addUnknownAsNew,
    dismissUnknown,
    openLineId,
    openLine: useCallback((id: string) => setOpenLineId(id), []),
    closeLine: useCallback(() => setOpenLineId(null), []),
    /** Selling still works after the count, but the cashier should know it isn't in it. */
    closedNote: todayClose
      ? `Today was closed at ${clockLabel(todayClose.closedAt)}. Sales from now on are recorded, but aren't in today's cash count.`
      : null,
  };
}
