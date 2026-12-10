import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Login } from '@/components/Login/implementation/Login';
import { makeStyles } from '@/theme/theme';

export default function LoginScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Login />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((color) => ({ safe: { flex: 1, backgroundColor: color.bg } }));
