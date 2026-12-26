import { Tabs } from 'expo-router';
import { Icon, type IconName } from '../../src/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { fonts, useColors } from '../../src/theme';

const icon = (name: IconName) => {
  const TabIcon = ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} />;
  return TabIcon;
};

export default function TabsLayout() {
  const { t, rtl } = useStore();
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 },
        tabBarStyle: {
          // Readex Pro is a tall typeface: the default bar would cut its labels.
          height: 64 + bottom,
          paddingTop: 6,
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          direction: rtl ? 'rtl' : 'ltr',
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="(today)" options={{ title: t.tabs.today, tabBarIcon: icon('sun') }} />
      <Tabs.Screen name="week" options={{ title: t.tabs.week, tabBarIcon: icon('week') }} />
      <Tabs.Screen name="me" options={{ title: t.tabs.me, tabBarIcon: icon('me') }} />
    </Tabs>
  );
}
