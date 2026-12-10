import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Reports } from '@/components/Reports/implementation/Reports';
import { makeStyles } from '@/theme/theme';

export default function ReportsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Reports />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
