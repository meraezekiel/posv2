import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayHistory } from '@/components/DayHistory/implementation/DayHistory';
import { color } from '@/theme/tokens';

export default function DaysScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DayHistory />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: color.bg } });
