import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/state/store';
import { Button } from '@/ui/button';
import { Screen } from '@/ui/page';
import { space } from '@/ui/theme';
import { useLayout } from '@/ui/use-layout';

/** Goes back to where someone came from, or to the first page after a reload in a browser. */
export const leave = (home: '/' | '/me' = '/') =>
  router.canGoBack() ? router.back() : router.replace(home);

/** What goes in a sheet that slides up, as tall as its content. Browsers show a page instead. */
export function Sheet({ children, home }: { children: ReactNode; home?: '/' | '/me' }) {
  const { t, rtl } = useLanguage();
  const { bottom } = useSafeAreaInsets();
  const { one } = useLayout();
  if (Platform.OS === 'web') {
    return (
      <Screen footer={<Button kind="plain" label={t.common.close} onPress={() => leave(home)} />}>
        {children}
      </Screen>
    );
  }
  // Kept as a real view: iOS would otherwise take a sideways list inside for the sheet's own scroller,
  // and stretch it over everything else.
  return (
    <View
      collapsable={false}
      style={[
        styles.sheet,
        { direction: rtl ? 'rtl' : 'ltr', paddingBottom: Math.max(bottom, space.l), ...one },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { width: '100%', alignSelf: 'center', paddingTop: space.xl, gap: space.l },
});
