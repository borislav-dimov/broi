import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { usePrefs } from '@/stores/prefs';

export const palettes = {
  light: {
    background: '#F7F8FC',
    surface: '#FFFFFF',
    text: '#111318',
    textSecondary: '#787D89',
    accent: '#6279DC',
    accentSoft: '#E8ECFB',
    border: '#E7E9F0',
    savings: '#27865D',
    danger: '#C4413A',
    onAccent: '#FFFFFF',
    // Filled-button glass: a deeper accent so white text keeps 4.5:1 contrast.
    fill: '#4A62CF',
    onFill: '#FFFFFF',
    // Glass is only for floating chrome (tab bar, round floating buttons, sheets).
    glassRegular: 'rgba(250,251,254,0.72)',
    glassClear: 'rgba(255,255,255,0.35)',
    glassFallback: 'rgba(250,251,254,0.94)',
    glassOpaque: '#FFFFFF',
    glassBorder: 'rgba(17,19,24,0.07)',
    glassShadow: '0px 6px 24px rgba(17,19,24,0.10)',
    lensRest: 'rgba(17,19,24,0.07)',
    // Flat content: gray capsules for fields, secondary buttons and round actions.
    field: '#EEF0F5',
    heroTop: '#DCE3FA',
    // Soft lift for white controls sitting on the tinted home header.
    raisedShadow: '0px 4px 14px rgba(40,56,120,0.10)',
  },
  dark: {
    background: '#0D1017',
    surface: '#171B25',
    text: '#F5F7FC',
    textSecondary: '#969CAA',
    accent: '#A0B1FF',
    accentSoft: '#252D46',
    border: '#292F3D',
    savings: '#72D49A',
    danger: '#FF8A80',
    onAccent: '#0D1017',
    fill: '#A0B1FF',
    onFill: '#0D1017',
    glassRegular: 'rgba(28,32,43,0.62)',
    glassClear: 'rgba(255,255,255,0.10)',
    glassFallback: 'rgba(28,32,43,0.94)',
    glassOpaque: '#171B25',
    glassBorder: 'rgba(255,255,255,0.12)',
    glassShadow: '0px 8px 28px rgba(0,0,0,0.45)',
    lensRest: 'rgba(255,255,255,0.12)',
    field: '#1D222E',
    heroTop: '#17244F',
    raisedShadow: '0px 4px 14px rgba(0,0,0,0.35)',
  },
} as const;

export type Colors = { [K in keyof typeof palettes.light]: string };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

// System fonts (SF Pro / Roboto); both cover Cyrillic.
export const type = {
  display: { fontSize: 46, lineHeight: 52, fontWeight: '700', letterSpacing: -1 },
  title: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.5 },
  headline: { fontSize: 19, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 23, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '500' },
  footnote: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 15, fontWeight: '500', letterSpacing: 0.1 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };
export const isIOS = Platform.OS === 'ios';

export function useScheme(): 'light' | 'dark' {
  const pref = usePrefs((s) => s.theme);
  const system = useColorScheme();
  return pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
}

export function useColors(): Colors {
  return palettes[useScheme()];
}

// Apple-like motion: critically damped springs (no overshoot or wobble), short durations.
export const motion = {
  press: { duration: 160, dampingRatio: 1 },
  move: { duration: 300, dampingRatio: 1 },
  sheet: { duration: 360, dampingRatio: 1 },
} as const;
