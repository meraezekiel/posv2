import { Stack } from 'expo-router';
import React from 'react';

import { color } from '@/theme/tokens';

// A link straight to a Reports page still puts the overview under it, so Back
// (and the next tap on the tab) can always reach the overview.
export const unstable_settings = { initialRouteName: 'index' };

export default function ReportsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
  );
}
