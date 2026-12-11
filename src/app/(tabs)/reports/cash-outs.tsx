import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CashOutHistory } from '@/components/CashOutHistory/implementation/CashOutHistory';
import { makeStyles } from '@/theme/theme';

export default function CashOutsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <CashOutHistory />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
