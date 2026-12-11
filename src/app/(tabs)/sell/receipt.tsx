import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Receipt } from '@/components/Receipt/implementation/Receipt';
import { makeStyles } from '@/theme/theme';

export default function ReceiptScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Receipt />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
