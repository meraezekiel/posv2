import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayHistory } from '@/components/DayHistory/implementation/DayHistory';
import { makeStyles } from '@/theme/theme';

export default function DaysScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DayHistory />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
