import type { ComponentProps } from 'react';
import type { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { fonts, useColors } from '../theme';

type Options = Exclude<ComponentProps<typeof Stack>['screenOptions'], Function | undefined>;

/** The phone's own header and back button, in our colours. Pages in a browser have their title inside. */
export function useHeader(): Options {
  const colors = useColors();
  return {
    headerShown: Platform.OS !== 'web',
    headerTintColor: colors.primary,
    headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
    headerLargeTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
    headerStyle: { backgroundColor: colors.background },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.background },
  };
}
