import React from 'react';
import { Animated, Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { makeStyles } from '@/theme/theme';

import { useSyncButtonHandler, type SyncState } from './useSyncButtonHandler';

const CLOUD = 'M7 18a4 4 0 0 1-.7-7.94A5.5 5.5 0 0 1 17 9.2 4.4 4.4 0 0 1 17.4 18H7z';

/** One tap target that shows whether the phone is up to date, and sends now when pressed. */
export function SyncButton({ state, onPress }: { state: SyncState; onPress: () => void }) {
  const styles = useStyles();
  const { tint, label, busy, rotation } = useSyncButtonHandler(state);

  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      {state === 'syncing' ? (
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M20 11a8 8 0 0 0-14.9-3M4 5v4h4" stroke={tint} {...LINE} />
            <Path d="M4 13a8 8 0 0 0 14.9 3M20 19v-4h-4" stroke={tint} {...LINE} />
          </Svg>
        </Animated.View>
      ) : (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d={CLOUD} stroke={tint} {...LINE} />
          {state === 'synced' ? <Path d="M9.5 13.5l2 2 3.5-3.5" stroke={tint} {...LINE} /> : null}
          {state === 'offline' ? <Path d="M4 4l16 16" stroke={tint} {...LINE} /> : null}
          {state === 'error' ? <Path d="M12 10.5v3M12 16v.4" stroke={tint} {...LINE} /> : null}
        </Svg>
      )}
    </Pressable>
  );
}

const LINE = { strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const useStyles = makeStyles((color) => ({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accentLine,
  },
  pressed: { opacity: 0.7 },
}));
