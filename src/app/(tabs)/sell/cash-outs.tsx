import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CashOutHistory } from '@/components/CashOutHistory/implementation/CashOutHistory';
import { makeStyles } from '@/theme/theme';

/**
 * Cash out history opened from the chip on Sell. It lives in the Sell stack so
 * Back returns to the cart instead of leaving the Reports tab stuck on this list.
 */
export default function SellCashOutsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <CashOutHistory />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
