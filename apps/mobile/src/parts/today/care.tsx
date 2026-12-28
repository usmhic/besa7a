import { router } from 'expo-router';
import { View } from 'react-native';
import { Section } from './section';
import { useStore } from '@/state/store';
import { Button, Text, useColors } from '@/ui';

/** Only for someone with a condition: what must be known today, then one thing to remember. */
export function Care() {
  const { t, today } = useStore();
  const colors = useColors();
  const { care } = today!;
  if (!care) return null;
  const { condition, part } = care.tip;
  return (
    <Section title={t.care.title}>
      {care.alerts.map((alert) => (
        <Text key={alert} size="strong">
          {t.careAlerts[alert]}
        </Text>
      ))}
      <View>
        <Text size="small" color={colors.muted}>
          {`${t.conditions[condition].name} · ${t.care[part]}`}
        </Text>
        <Text>{t.conditions[condition][part]}</Text>
      </View>
      <Button kind="plain" label={t.care.guide} onPress={() => router.push('/health')} />
    </Section>
  );
}
