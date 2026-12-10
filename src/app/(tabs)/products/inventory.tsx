import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Inventory } from '@/components/Inventory/implementation/Inventory';
import { makeStyles } from '@/theme/theme';

export default function InventoryScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Inventory />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
