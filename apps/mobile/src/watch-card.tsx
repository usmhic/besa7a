import { useEffect, useState } from 'react';
import { dayName, fill } from './format';
import { health } from './health';
import { useStore } from './store';
import { useColors } from './theme';
import { Button, Card, Text } from './ui';

export function WatchCard() {
  const { t, me, locale, watch, connectWatch, syncWatch } = useStore();
  const colors = useColors();
  const [available, setAvailable] = useState(true);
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
      <Text size="small" color={colors.muted}>
        {t.watch.privacy}
      </Text>
    </Card>
  );
}
