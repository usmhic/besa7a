import { useColorScheme } from 'react-native';

/** Aubergine and lime. The rules are in docs/brand.md. */
export const brand = { aubergine: '#3d1152', lime: '#d3f34b', ink: '#210a2e' };

const light = {
  background: '#fbf9f4',
  surface: '#ffffff',
  soft: '#f1eaf4',
  line: '#e6deea',
  ink: brand.ink,
  muted: '#6a5a73',
  /** Buttons and selected choices. */
  primary: brand.aubergine,
  onPrimary: '#ffffff',
  danger: '#b3261e',
};
export type Colors = typeof light;

const dark: Colors = {
  background: '#150819',
  surface: '#221129',
  soft: '#321c3b',
  line: '#40274a',
  ink: '#f6f0f8',
  muted: '#bba9c4',
  primary: brand.lime,
  onPrimary: brand.ink,
  danger: '#ffb4ab',
};

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);

export const fonts = {
  regular: 'ReadexPro_400Regular',
  medium: 'ReadexPro_500Medium',
  bold: 'ReadexPro_700Bold',
} as const;

export const space = { s: 8, m: 14, l: 20, xl: 32 } as const;
export const radius = 22;
