import { LOCALE_NAMES, LOCALES } from '@besa7a/core';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { api, errorKey } from '../../../src/api';
import { HealthSection } from '../../../src/health-section';
import { ask, tell } from '../../../src/native/ask';
import { Action, Form, Line, Pick, Section } from '../../../src/native/form';
import { shareData } from '../../../src/share-data';
import { useStore } from '../../../src/store';
import { Page, PageTitle } from '../../../src/ui';

export default function MeScreen() {
  const { t, me, token, locale, setLocale, signOut, deleteAccount } = useStore();
  const profile = me?.profile;
  if (!profile) return null;

  /** A row has no room to explain itself, so the phone does. */
  const run = (task: () => Promise<void>) =>
    void task().catch((error) => tell(t.errors[errorKey(error)]));
  const leaveApp = async () => {
    const sure =
      me.email ||
      (await ask({
        title: t.me.signOut,
        text: t.me.signOutWarning,
        yes: t.me.signOut,
        no: t.common.cancel,
      }));
    if (sure) await signOut();
  };
  const deleteAll = async () => {
    const sure = await ask({
      title: t.me.delete,
      text: t.me.deleteWarning,
      yes: t.me.deleteConfirm,
      no: t.common.cancel,
    });
    if (sure) await deleteAccount();
  };

  return (
    <Page>
      <Form>
        <PageTitle>{t.me.title}</PageTitle>
        <Section title={t.me.plan}>
          <Line label={t.fields.goal} value={t.goals[profile.goal]} />
          <Line label={t.fields.place} value={t.places[profile.place]} />
          <Line label={t.fields.days} value={String(profile.daysPerWeek)} />
          {profile.conditions.length > 0 ? (
            <Action label={t.care.guide} onPress={() => router.push('/health')} />
          ) : null}
          <Action label={t.me.edit} onPress={() => router.push('/plan')} />
        </Section>
        <HealthSection run={run} />
        <Section title={t.me.language}>
          <Pick
            open
            options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
            selected={locale}
            onSelect={setLocale}
          />
        </Section>
        <Section title={t.me.account} footer={me.email ? undefined : t.me.accountHint}>
          {me.email ? (
            <Line label={t.me.email} value={me.email} />
          ) : (
            <Action label={t.me.keep} onPress={() => router.push('/keep')} />
          )}
          <Action
            label={t.me.export}
            onPress={() => run(async () => shareData(await api.export(token!)))}
          />
          <Action label={t.me.signOut} onPress={() => run(leaveApp)} />
          <Action danger label={t.me.delete} onPress={() => run(deleteAll)} />
        </Section>
        <Section footer={`${t.welcome.medical}\n\n${t.me.licence}`}>
          <Action
            label={t.me.source}
            onPress={() => Linking.openURL('https://github.com/usmhic/besa7a')}
          />
        </Section>
      </Form>
    </Page>
  );
}
