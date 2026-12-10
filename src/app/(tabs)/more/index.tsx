import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { More } from '@/components/More/implementation/More';
import { makeStyles } from '@/theme/theme';

export default function MoreScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <More />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
