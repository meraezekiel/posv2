import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SalesHistory } from '@/components/SalesHistory/implementation/SalesHistory';
import { makeStyles } from '@/theme/theme';

export default function SalesScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <SalesHistory />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
