import React from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UtangTabs } from '@/components/UtangTabs/implementation/UtangTabs';
import { makeStyles } from '@/theme/theme';

export default function UtangScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <UtangTabs />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({
  safe: { flex: 1, backgroundColor: color.bg },
  fill: { flex: 1 },
}));
