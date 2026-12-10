import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CashOutHistory } from '@/components/CashOutHistory/implementation/CashOutHistory';
import { color } from '@/theme/tokens';

export default function CashOutsScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <CashOutHistory />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: color.bg } });
