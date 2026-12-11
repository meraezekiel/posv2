import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RefundSale } from '@/components/RefundSale/implementation/RefundSale';
import { makeStyles } from '@/theme/theme';

export default function RefundScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <RefundSale />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
