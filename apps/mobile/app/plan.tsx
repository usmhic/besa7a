import { router } from 'expo-router';
import { useState } from 'react';
import {
  BodyFields,
  bodyIsFilled,
  FoodFields,
  fromDraft,
  GoalFields,
  toDraft,
  TrainFields,
  type Draft,
} from '../src/profile-fields';
import { useStore } from '../src/store';
import { Button, Row, Screen, Text } from '../src/ui';

export default function Plan() {
  const { t, me, saveProfile } = useStore();
  const [draft, setDraft] = useState(() => toDraft(me!.profile!));
  const change = (part: Partial<Draft>) => setDraft((now) => ({ ...now, ...part }));
  const close = () => router.replace('/me');
  return (
    <Screen
      footer={
        <Row>
          <Button kind="plain" label={t.common.cancel} onPress={close} />
          <Button
            label={t.common.save}
            disabled={!bodyIsFilled(draft)}
            onPress={async () => {
              await saveProfile(fromDraft(draft));
              close();
            }}
          />
        </Row>
      }
    >
      <Text size="title">{t.me.plan}</Text>
      <GoalFields draft={draft} change={change} label={t.fields.goal} />
      <TrainFields draft={draft} change={change} />
      <FoodFields draft={draft} change={change} label={t.fields.avoid} />
      <BodyFields draft={draft} change={change} />
    </Screen>
  );
}
