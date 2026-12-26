import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useLanguage } from '../store';
import { space } from '../theme';
import { Button, Screen } from '../ui';

/** Goes back to where someone came from, or to the first page after a reload in a browser. */
export const leave = (home: '/' | '/me' = '/') =>
  router.canGoBack() ? router.back() : router.replace(home);

/** What goes in a sheet that slides up, as tall as its content. Browsers show a page instead. */
export function Sheet({ children, home }: { children: ReactNode; home?: '/' | '/me' }) {
  const { t, rtl } = useLanguage();
  const { bottom } = useSafeAreaInsets();
  if (Platform.OS === 'web') {
    return (
      <Screen footer={<Button kind="plain" label={t.common.close} onPress={() => leave(home)} />}>
        {children}
      </Screen>
    );
  }
  return (
    <View
      style={[
        styles.sheet,
        { direction: rtl ? 'rtl' : 'ltr', paddingBottom: Math.max(bottom, space.l) },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.l, paddingTop: space.xl, gap: space.l },
});
