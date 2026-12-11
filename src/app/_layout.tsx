import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CloudSyncProvider } from '@/cloud/cloud-sync';
import { BusyOverlay } from '@/components/BusyOverlay/implementation/BusyOverlay';
import { ConfirmDialog } from '@/components/ConfirmDialog/implementation/ConfirmDialog';
import { WhatsNew } from '@/components/WhatsNew/implementation/WhatsNew';
import { PosStoreProvider, usePosStore } from '@/store/pos-store';
import { UiStoreProvider } from '@/store/ui-store';
import { makeStyles, useColors } from '@/theme/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  return (
    <SafeAreaProvider>
      <PosStoreProvider>
        {/* Sends products and sales to the owner's web dashboard when signed in. */}
        <CloudSyncProvider>
          <UiStoreProvider>
            <StatusBar style="auto" />
            <AppShell fontsLoaded={fontsLoaded} />
          </UiStoreProvider>
        </CloudSyncProvider>
      </PosStoreProvider>
    </SafeAreaProvider>
  );
}

/**
 * Holds the splash until the fonts are in and the saved store has been read,
 * so a returning user never sees first-run setup flash past.
 */
function AppShell({ fontsLoaded }: { fontsLoaded: boolean }) {
  const color = useColors();
  const styles = useStyles();
  const { hydrated } = usePosStore();

  // The window behind the screens (under the status bar and sheets) follows the theme too.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(color.bg);
  }, [color.bg]);

  if (!fontsLoaded || !hydrated) return <View style={styles.blank} />;

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      {/* Overlays live above every screen, including onboarding and login. */}
      <ConfirmDialog />
      <BusyOverlay />
      <WhatsNew />
    </>
  );
}

const useStyles = makeStyles((color) => ({ blank: { flex: 1, backgroundColor: color.bg } }));
