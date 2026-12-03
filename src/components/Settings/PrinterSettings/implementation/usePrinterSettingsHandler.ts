import { useCallback } from 'react';
import { Linking, Platform } from 'react-native';

import { useReceiptOutput } from '@/hooks/use-receipt-output';
import { usePosStore } from '@/store/pos-store';

/** How a Bluetooth thermal printer gets connected, in the order it's done. */
const STEPS = [
  'Turn the printer on and pair it in the phone’s Bluetooth settings (PIN is usually 0000 or 1234).',
  'Install the printer’s print-service app — RawBT works with most 58 mm and 80 mm printers.',
  'Print a test page below and pick the printer in the print window. After that it’s remembered.',
];

export function usePrinterSettingsHandler() {
  const { printer, setPrinter, showGlobalToast } = usePosStore();
  const { testPage } = useReceiptOutput(showGlobalToast);

  const tested = printer.testedAt != null;

  const openBluetooth = useCallback(async () => {
    try {
      if (Platform.OS === 'android') await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
      else if (Platform.OS === 'ios') await Linking.openSettings();
      else showGlobalToast('Open Bluetooth settings on the phone');
    } catch {
      showGlobalToast('Open Bluetooth settings on the phone');
    }
  }, [showGlobalToast]);

  return {
    status: tested ? 'Test page sent to the printer' : 'No test page printed yet',
    sub: `${printer.paper} mm paper · ${printer.auto ? 'auto-print on' : 'auto-print off'}`,
    tested,
    steps: STEPS,
    openBluetooth,
    canOpenBluetooth: Platform.OS !== 'web',
    paperOptions: [
      { key: '58', label: '58 mm' },
      { key: '80', label: '80 mm' },
    ],
    paper: printer.paper,
    setPaper: (key: string) => setPrinter({ paper: key as '58' | '80' }),
    auto: printer.auto,
    toggleAuto: () => setPrinter({ auto: !printer.auto }),
    testPage: () => void testPage(),
  };
}
