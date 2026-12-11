import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SaleDetail } from '@/components/SaleDetail/implementation/SaleDetail';
import { makeStyles } from '@/theme/theme';

export default function SaleDetailScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <SaleDetail />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
