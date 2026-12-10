import React from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Onboarding } from '@/components/Onboarding/implementation/Onboarding';
import { makeStyles } from '@/theme/theme';

export default function OnboardingScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Onboarding />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({
  safe: { flex: 1, backgroundColor: color.bg },
  fill: { flex: 1 },
}));
