import { StyleSheet, useColorScheme } from 'react-native';

import { dark, light, type Palette } from './tokens';

/** The palette for the phone's light or dark setting. Re-renders when it changes. */
export function useColors(): Palette {
  // Anything but an explicit 'dark' (including no answer yet) is light, as on the dashboard.
  return useColorScheme() === 'dark' ? dark : light;
}

/**
 * A style sheet built from the palette, one per scheme and made once:
 * `const useStyles = makeStyles((color) => ({ ... }))`, then
 * `const styles = useStyles()` at the top of the component.
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  build: (color: Palette) => T & StyleSheet.NamedStyles<any>,
) {
  const made = new Map<Palette, T>();
  return function useStyles(): T {
    const palette = useColors();
    let sheet = made.get(palette);
    if (!sheet) {
      sheet = StyleSheet.create(build(palette));
      made.set(palette, sheet);
    }
    return sheet;
  };
}
