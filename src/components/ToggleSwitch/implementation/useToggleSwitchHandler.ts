import { useColors } from '@/theme/theme';

export function useToggleSwitchHandler(value: boolean) {
  const color = useColors();
  return {
    trackStyle: {
      backgroundColor: value ? color.accentDeep : color.surfaceSunken,
      borderColor: value ? color.accent : color.line,
    },
    knobStyle: {
      left: value ? 20 : 2,
      backgroundColor: value ? color.accentPale : color.lineStrong,
    },
  };
}
