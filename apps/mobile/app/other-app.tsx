import { useState } from 'react';
import { Platform } from 'react-native';
import { api, BASE } from '../src/api';
import { leave } from '../src/native/sheet';
import { useStore } from '../src/store';
import { useColors } from '../src/theme';
import { Button, Card, PageTitle, Screen, Text } from '../src/ui';

/** For everything that does not share with Apple Health or Health Connect. See docs/guide.md. */
export default function OtherApp() {
  const { t, token } = useStore();
  const colors = useColors();
  const [key, setKey] = useState<string | null>(null);
  const address = `${BASE || (Platform.OS === 'web' ? window.location.origin : '')}/v1/health`;
  return (
    <Screen
      footer={
        Platform.OS === 'web' ? (
          <Button kind="plain" label={t.common.back} onPress={() => leave('/me')} />
        ) : undefined
      }
    >
      <PageTitle>{t.watch.other}</PageTitle>
      <Text color={colors.muted}>{t.watch.otherBody}</Text>
      {key ? (
        <Card>
          <Text size="small" color={colors.muted}>
            {t.watch.otherAddress}
          </Text>
          <Text selectable>{`PUT ${address}`}</Text>
          <Text size="small" color={colors.muted}>
            {t.watch.otherKey}
          </Text>
          <Text selectable>{key}</Text>
        </Card>
      ) : (
        <Button
          label={t.watch.otherMake}
          onPress={async () => setKey((await api.createHealthKey(token!)).token)}
        />
      )}
    </Screen>
  );
}
