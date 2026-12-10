import { Stack } from 'expo-router';
import React from 'react';

import { useColors } from '@/theme/theme';

/** Sell keeps the tab bar visible while it steps to Payment and Receipt. */
export default function SellLayout() {
  const color = useColors();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}
    />
  );
}
