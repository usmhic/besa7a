import { Platform, useColorScheme, type TextStyle } from 'react-native';

/** Aubergine and lime. The rules are in docs/brand.md. */
export const brand = { aubergine: '#3d1152', lime: '#d3f34b', ink: '#210a2e' } as const;

const light = {
  background: '#fbf9f4',
  surface: '#ffffff',
  /** Under what slides over a page. In the dark it is lighter than the page, or its edge would not show. */
  sheet: '#fbf9f4',
  soft: '#f1eaf4',
  line: '#e6deea',
  ink: brand.ink,
  muted: '#6a5a73',
  /** Buttons and selected choices. */
  primary: brand.aubergine,
  onPrimary: '#ffffff',
  danger: '#b3261e',
} as const;
export type Colors = Record<keyof typeof light, `#${string}`>;

const dark: Colors = {
  background: '#150819',
  surface: '#221129',
  sheet: '#221129',
  soft: '#321c3b',
  line: '#40274a',
  ink: '#f6f0f8',
  muted: '#bba9c4',
  primary: brand.lime,
  onPrimary: brand.ink,
  danger: '#ffb4ab',
};

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);

/** The brand's typeface: everything in browsers, and the big words on phones. */
export const fonts = {
  regular: 'ReadexPro_400Regular',
  medium: 'ReadexPro_500Medium',
  bold: 'ReadexPro_700Bold',
} as const;

const web = Platform.OS === 'web';
/** On phones, reading text uses the phone's own typeface and grows with its text size setting. */
export const type = {
  title: { fontSize: 30, lineHeight: 42, fontFamily: fonts.bold },
  heading: { fontSize: 21, lineHeight: 32, fontFamily: fonts.bold },
  strong: web
    ? { fontSize: 16, lineHeight: 26, fontFamily: fonts.medium }
    : { fontSize: 17, fontWeight: '600' },
  body: web ? { fontSize: 16, lineHeight: 26, fontFamily: fonts.regular } : { fontSize: 17 },
  small: web ? { fontSize: 14, lineHeight: 22, fontFamily: fonts.regular } : { fontSize: 15 },
} as const satisfies Record<string, TextStyle>;

export const space = { s: 8, m: 14, l: 20, xl: 32 } as const;
export const radius = 22;
