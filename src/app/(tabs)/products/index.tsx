import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProductList } from '@/components/ProductList/implementation/ProductList';
import { makeStyles } from '@/theme/theme';

export default function ProductsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ProductList />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
