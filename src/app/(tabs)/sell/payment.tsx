import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Payment } from '@/components/Payment/implementation/Payment';
import { makeStyles } from '@/theme/theme';

export default function PaymentScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Payment />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
