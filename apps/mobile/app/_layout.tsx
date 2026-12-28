import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_500Medium } from '@expo-google-fonts/readex-pro/500Medium';
import { ReadexPro_700Bold } from '@expo-google-fonts/readex-pro/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, LocaleProvider, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useHeader } from '@/native/header';
import { StoreProvider, useStore } from '@/state/store';
import { useColors } from '@/ui';

void SplashScreen.preventAutoHideAsync();

function Screens() {
  const { ready, me, t, rtl } = useStore();
  const colors = useColors();
  const header = useHeader();
  const [fontsReady, fontsFailed] = useFonts({
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_700Bold,
  });
  const show = ready && (fontsReady || fontsFailed != null);
  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);
  if (!show) return null;

  const hasPlan = me?.profile != null;
  const sheet = {
    presentation: 'formSheet',
    headerShown: false,
    sheetAllowedDetents: 'fitToContents',
    sheetGrabberVisible: true,
    sheetCornerRadius: 28,
    contentStyle: { backgroundColor: colors.background },
  } as const;
  return (
    <LocaleProvider direction={rtl ? 'rtl' : 'ltr'}>
      <Stack screenOptions={header}>
        <Stack.Protected guard={hasPlan}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t.tabs.today }} />
          <Stack.Screen name="plan" options={{ title: t.me.plan }} />
          <Stack.Screen name="health" options={{ title: t.care.title }} />
          <Stack.Screen name="other-app" options={{ title: t.watch.other }} />
          <Stack.Screen name="keep" options={sheet} />
          <Stack.Screen name="meal/[slot]" options={sheet} />
          <Stack.Screen
            name="workout"
            options={{ presentation: 'fullScreenModal', headerShown: false }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!hasPlan}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </LocaleProvider>
  );
}

/** What the system draws around our screens, in our colours. */
function useNavigationTheme() {
  const colors = useColors();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.ink,
      border: colors.line,
    },
  };
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemeProvider value={useNavigationTheme()}>
          <StatusBar style="auto" />
          <Screens />
        </ThemeProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
