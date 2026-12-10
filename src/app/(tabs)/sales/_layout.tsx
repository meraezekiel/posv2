import { Stack } from 'expo-router';
import React from 'react';

import { useColors } from '@/theme/theme';

export default function SalesLayout() {
  const color = useColors();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
  );
}
