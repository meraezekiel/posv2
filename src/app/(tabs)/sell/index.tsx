import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScanCart } from '@/components/ScanCart/implementation/ScanCart';
import { makeStyles } from '@/theme/theme';

export default function SellScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScanCart />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
