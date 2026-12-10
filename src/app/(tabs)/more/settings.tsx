import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Settings } from '@/components/Settings/implementation/Settings';
import { makeStyles } from '@/theme/theme';

export default function SettingsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Settings />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
