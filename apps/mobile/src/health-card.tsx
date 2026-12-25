import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api, BASE } from './api';
import { dayName, fill } from './format';
import { health } from './health';
import { useStore } from './store';
import { useColors } from './theme';
import { Button, Card, Text } from './ui';

export function HealthCard() {
  const { t, me, locale, watch, connectWatch, syncWatch } = useStore();
  const colors = useColors();
  const [available, setAvailable] = useState(true);
  const [other, setOther] = useState(false);
  useEffect(() => {
    if (health.name) health.available().then(setAvailable, () => setAvailable(false));
  }, []);
  const source = health.name ?? '';
  const last = me?.lastHealthDate;
  return (
    <Card>
      <Text size="heading">{t.watch.title}</Text>
      {!source ? <Text color={colors.muted}>{t.watch.phoneOnly}</Text> : null}
      {source && !available ? <Text color={colors.muted}>{t.watch.unavailable}</Text> : null}
      {source && available ? (
        <>
          <Text color={colors.muted}>
            {fill(watch.connected ? t.watch.connected : t.watch.body, { source })}
          </Text>
          {watch.empty ? <Text>{fill(t.watch.nothing, { source })}</Text> : null}
          <Button
            label={watch.connected ? t.watch.sync : fill(t.watch.connect, { source })}
            disabled={watch.syncing}
            onPress={watch.connected ? syncWatch : connectWatch}
          />
        </>
      ) : null}
      {last ? (
        <Text size="small">{fill(t.watch.lastSync, { date: dayName(last, locale, 'long') })}</Text>
      ) : null}
      {other ? (
        <OtherApp />
      ) : (
        <Button kind="plain" label={t.watch.other} onPress={() => setOther(true)} />
      )}
      <Text size="small" color={colors.muted}>
        {t.watch.privacy}
      </Text>
    </Card>
  );
}

/** For everything that does not share with Apple Health or Health Connect. See docs/guide.md. */
function OtherApp() {
  const { t, token } = useStore();
  const colors = useColors();
  const [key, setKey] = useState<string | null>(null);
  const address = `${BASE || (Platform.OS === 'web' ? window.location.origin : '')}/v1/health`;
  return (
    <>
      <Text size="strong">{t.watch.other}</Text>
      <Text size="small" color={colors.muted}>
        {t.watch.otherBody}
      </Text>
      {key ? (
        <>
          <Text size="small" color={colors.muted}>
            {t.watch.otherAddress}
          </Text>
          <Text size="small" selectable>{`PUT ${address}`}</Text>
          <Text size="small" color={colors.muted}>
            {t.watch.otherKey}
          </Text>
          <Text size="small" selectable>
            {key}
          </Text>
        </>
      ) : (
        <Button
          label={t.watch.otherMake}
          onPress={async () => setKey((await api.createHealthKey(token!)).token)}
        />
      )}
    </>
  );
}
