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
    // Liquid Glass material (Glisse-style): tint over blur, lit rim, soft shadow.
    glassRegular: 'rgba(255,255,255,0.42)',
    glassClear: 'rgba(255,255,255,0.14)',
    glassFallback: 'rgba(255,255,255,0.72)',
    glassOpaque: '#FFFFFF',
    rimBright: 'rgba(255,255,255,0.95)',
    rimDim: 'rgba(255,255,255,0.18)',
    rimEdge: 'rgba(17,19,24,0.08)',
    lensRest: 'rgba(17,19,24,0.06)',
    glassShadow: '0px 8px 28px rgba(28,36,70,0.14)',
    backdropA: '#6279DC',
    backdropB: '#3FB6A8',
    backdropC: '#F2A65A',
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
    glassRegular: 'rgba(30,35,48,0.48)',
    glassClear: 'rgba(30,35,48,0.16)',
    glassFallback: 'rgba(30,35,48,0.78)',
    glassOpaque: '#171B25',
    rimBright: 'rgba(255,255,255,0.42)',
    rimDim: 'rgba(255,255,255,0.05)',
    rimEdge: 'rgba(0,0,0,0.35)',
    lensRest: 'rgba(255,255,255,0.10)',
    glassShadow: '0px 10px 30px rgba(0,0,0,0.45)',
    backdropA: '#5568D8',
    backdropB: '#1E8C80',
    backdropC: '#B86A2E',
  },
} as const;

export type Colors = { [K in keyof typeof palettes.light]: string };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

// System fonts (SF Pro / Roboto); both cover Cyrillic.
export const type = {
  display: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -0.8 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 11, lineHeight: 13, fontWeight: '500', letterSpacing: 0.1 },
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
