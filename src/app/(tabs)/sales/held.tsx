import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HeldSales } from '@/components/HeldSales/implementation/HeldSales';
import { makeStyles } from '@/theme/theme';

export default function HeldSalesScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <HeldSales />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
