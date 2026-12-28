import { NativeTabs } from 'expo-router/native-tabs';
import { useStore } from '@/state/store';
import { useColors } from '@/ui';

/** The system's tab bar. Browsers have their own file next to this one. */
export default function TabsLayout() {
  const { t, rtl } = useStore();
  const colors = useColors();
  return (
    <NativeTabs
      tintColor={colors.primary}
      unstable_nativeProps={{ direction: rtl ? 'rtl' : 'ltr' }}
      // Android would otherwise take the colours of the wallpaper; the iPhone's bar is glass.
      {...(process.env.EXPO_OS === 'android' && {
        backgroundColor: colors.surface,
        indicatorColor: colors.soft,
        rippleColor: colors.soft,
        iconColor: { default: colors.muted, selected: colors.primary },
        labelStyle: { default: { color: colors.muted }, selected: { color: colors.primary } },
      })}
    >
      <NativeTabs.Trigger name="(today)">
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="sunny" />
        <NativeTabs.Trigger.Label>{t.tabs.today}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="week">
        <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="bar_chart" />
        <NativeTabs.Trigger.Label>{t.tabs.week}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>{t.tabs.me}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
