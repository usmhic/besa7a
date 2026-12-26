import { CARE_PARTS } from '@besa7a/core';
import { Linking, Platform, View } from 'react-native';
import { leave } from '../src/native/sheet';
import { useStore } from '../src/store';
import { useColors } from '../src/theme';
import { Button, Card, PageTitle, Screen, Text } from '../src/ui';

const SOURCES = 'https://github.com/usmhic/besa7a/blob/main/docs/health.md';

/** How to live with what you have: food, movement, sleep and when to see a doctor. */
export default function Health() {
  const { t, me } = useStore();
  const colors = useColors();
  return (
    <Screen
      footer={
        Platform.OS === 'web' ? (
          <Button kind="plain" label={t.common.back} onPress={() => leave('/')} />
        ) : undefined
      }
    >
      <PageTitle>{t.care.title}</PageTitle>
      {me!.profile!.conditions.map((condition) => (
        <Card key={condition}>
          <Text size="heading">{t.conditions[condition].name}</Text>
          {CARE_PARTS.map((part) => (
            <View key={part}>
              <Text size="strong">{t.care[part]}</Text>
              <Text>{t.conditions[condition][part]}</Text>
            </View>
          ))}
        </Card>
      ))}
      <Card>
        <Text size="heading">{t.care.sleep}</Text>
        <Text>{t.care.sleepText}</Text>
      </Card>
      <Text size="small" color={colors.muted}>
        {t.welcome.medical}
      </Text>
      <Button kind="plain" label={t.care.sources} onPress={() => Linking.openURL(SOURCES)} />
    </Screen>
  );
}
