import { useState } from 'react';
import { Platform } from 'react-native';
import { Form } from '../src/native/form';
import { leave } from '../src/native/sheet';
import {
  BodyFields,
  bodyIsFilled,
  FoodFields,
  fromDraft,
  GoalFields,
  HealthFields,
  toDraft,
  TrainFields,
  type Draft,
} from '../src/profile-fields';
import { useStore } from '../src/store';
import { Button, Page, PageTitle, Row } from '../src/ui';

export default function Plan() {
  const { t, me, saveProfile } = useStore();
  const [draft, setDraft] = useState(() => toDraft(me!.profile!));
  const change = (part: Partial<Draft>) => setDraft((now) => ({ ...now, ...part }));
  const close = () => leave('/me');
  return (
    <Page
      footer={
        <Row>
          {Platform.OS === 'web' ? (
            <Button kind="plain" label={t.common.cancel} onPress={close} />
          ) : null}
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
      <Form>
        <PageTitle>{t.me.plan}</PageTitle>
        <GoalFields draft={draft} change={change} title={t.fields.goal} />
        <TrainFields draft={draft} change={change} />
        <HealthFields draft={draft} change={change} title={t.fields.conditions} />
        <FoodFields draft={draft} change={change} title={t.fields.avoid} />
        <BodyFields draft={draft} change={change} />
      </Form>
    </Page>
  );
}
