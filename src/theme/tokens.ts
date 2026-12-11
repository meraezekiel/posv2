/**
 * Design tokens, matched to the owner's web dashboard (dashboard/src/index.css)
 * so the till and the dashboard look like one product. Each colour has a light
 * and a dark value; the app follows the phone's setting, as the dashboard
 * follows the browser's. Read them through useColors / makeStyles in
 * '@/theme/theme', never directly, so screens switch with the phone.
 */
export type Palette = {
  /** Screen background (dashboard --bg). */
  bg: string;
  /** Behind the screen: the area around sheets and the splash. */
  bgDeep: string;
  /** Cards and sheets (--surface). */
  surface: string;
  /** Fields and inset rows (--surface-2). */
  surfaceSunken: string;
  navBar: string;

  text: string;
  /** Headings and figures that should stand out most. */
  textBright: string;
  textMuted: string;
  textDim: string;
  textFaint: string;

  /** The dashboard's red-orange (--accent): progress, highlights, links. */
  accent: string;
  /** Accent for text and icons on the page background. */
  accentSoft: string;
  /** Accent for text on a selected (accentInk) background. */
  accentPale: string;
  /** Background of a selected chip or the main button (--accent-soft). */
  accentInk: string;
  /** Accent border that should not shout. */
  accentLine: string;
  accentDeep: string;

  /** Borders (--border). */
  line: string;
  lineStrong: string;
  hairline: string;
  hairlineSoft: string;
  /** Touch ripple on Android. */
  ripple: string;
};

export const light: Palette = {
  bg: '#e3e5e9',
  bgDeep: '#d3d6db',
  surface: '#f4f5f7',
  surfaceSunken: '#eceef1',
  navBar: '#f4f5f7',

  text: '#17181b',
  textBright: '#0b0c0e',
  textMuted: '#3f434b',
  textDim: '#555962',
  textFaint: '#666a73',

  accent: '#e5452a',
  accentSoft: '#c73a21',
  accentPale: '#9f2d18',
  accentInk: '#fbe0da',
  accentLine: '#efa595',
  accentDeep: '#f4c2b7',

  line: '#d9dce1',
  lineStrong: '#c2c6cd',
  hairline: 'rgba(23,24,27,0.1)',
  hairlineSoft: 'rgba(23,24,27,0.06)',
  ripple: 'rgba(229,69,42,0.12)',
};

export const dark: Palette = {
  bg: '#0f1012',
  bgDeep: '#08090a',
  surface: '#1a1b1f',
  surfaceSunken: '#232429',
  navBar: '#1a1b1f',

  text: '#ececef',
  textBright: '#ffffff',
  textMuted: '#c2c5cc',
  textDim: '#a6aab3',
  textFaint: '#9a9ea8',

  accent: '#ff6a4d',
  accentSoft: '#ff8a70',
  accentPale: '#ffc2b5',
  accentInk: '#3a1f1a',
  accentLine: '#7a3426',
  accentDeep: '#5a2a20',

  line: '#2c2d33',
  lineStrong: '#44464e',
  hairline: 'rgba(236,236,239,0.1)',
  hairlineSoft: 'rgba(236,236,239,0.06)',
  ripple: 'rgba(255,106,77,0.14)',
};

/** Rounder, like the dashboard's cards and pill buttons. */
export const radius = {
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Inter is loaded at the root layout; these are the family names it registers. */
export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'monospace',
} as const;

export const tabularNums = { fontVariant: ['tabular-nums' as const] };
