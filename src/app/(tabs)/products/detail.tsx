import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProductDetail } from '@/components/ProductDetail/implementation/ProductDetail';
import { makeStyles } from '@/theme/theme';

export default function ProductDetailScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ProductDetail />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
