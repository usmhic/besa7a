import { useLanguage } from '@/state/store';
import { type Colors, useColors } from '@/ui/theme';

/** SwiftUI and Compose need to be told: the app's language can differ from the phone's. */
export function useLayoutDirection(): 'leftToRight' | 'rightToLeft' {
  return useLanguage().rtl ? 'rightToLeft' : 'leftToRight';
}

/** For Compose, which would take the colours of the phone's wallpaper: ours instead. */
export function useBrandHost() {
  const colors: Colors = useColors();
  return {
    layoutDirection: useLayoutDirection(),
    seedColor: colors.primary,
    colorOverrides: {
      primary: colors.primary,
      onPrimary: colors.onPrimary,
      background: colors.background,
      surface: colors.background,
      onSurface: colors.ink,
      onSurfaceVariant: colors.muted,
      surfaceBright: colors.surface,
      surfaceContainer: colors.surface,
      surfaceContainerLow: colors.surface,
      surfaceContainerHigh: colors.surface,
      outlineVariant: colors.line,
    },
  };
}
