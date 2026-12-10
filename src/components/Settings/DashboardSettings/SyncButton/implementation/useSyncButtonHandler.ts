import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

import { useColors } from '@/theme/theme';
import type { Palette } from '@/theme/tokens';

export type SyncState = 'synced' | 'syncing' | 'offline' | 'error';

const look = (color: Palette): Record<SyncState, { tint: string; label: string }> => ({
  synced: { tint: color.accentSoft, label: 'Up to date. Tap to send now.' },
  syncing: { tint: color.accentSoft, label: 'Sending…' },
  offline: { tint: color.textDim, label: 'No signal. Tap to try again.' },
  error: { tint: color.accentPale, label: 'Couldn’t send. Tap to try again.' },
});

export function useSyncButtonHandler(state: SyncState) {
  const color = useColors();
  const [turn] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (active) setReduceMotion(on);
    });
    return () => {
      active = false;
    };
  }, []);

  // The arrows only turn while sending, and not at all for people who asked for less motion.
  useEffect(() => {
    if (state !== 'syncing' || reduceMotion) {
      turn.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, state, turn]);

  return {
    ...look(color)[state],
    busy: state === 'syncing',
    rotation: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }),
  };
}
