import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { dayName, fill } from '@/domain/format';
import { health } from '@/health';
import { Action, Line, Section } from '@/native/form';
import { useStore } from '@/state/store';

/** Whether a watch is connected, and how to connect one. */
export function HealthSection({ run }: { run: (task: () => Promise<void>) => void }) {
  const { t, me, locale, watch, connectWatch, syncWatch } = useStore();
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    if (health.name) health.available().then(setAvailable, () => setAvailable(false));
  }, []);
  const source = health.name;
  const last = me?.lastHealthDate;
  let about = t.watch.phoneOnly;
  if (source) {
    about = fill(
      watch.empty ? t.watch.nothing : watch.connected ? t.watch.connected : t.watch.body,
      {
        source,
      },
    );
    if (!available) about = t.watch.unavailable;
  }
  return (
    <Section title={t.watch.title} footer={`${about} ${t.watch.privacy}`}>
      {last ? <Line label={t.watch.lastSync} value={dayName(last, locale, 'long')} /> : null}
      {source && available ? (
        <Action
          label={
            watch.syncing
              ? t.common.loading
              : watch.connected
                ? t.watch.sync
                : fill(t.watch.connect, { source })
          }
          disabled={watch.syncing}
          onPress={() => run(watch.connected ? syncWatch : connectWatch)}
        />
      ) : null}
      <Action label={t.watch.other} onPress={() => router.push('/other-app')} />
    </Section>
  );
}
