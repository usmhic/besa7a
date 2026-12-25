import { router } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';
import { api } from '../../src/api';
import { LanguageChoice } from '../../src/language';
import { LoginFields } from '../../src/login-fields';
import { shareData } from '../../src/share-data';
import { useStore } from '../../src/store';
import { useColors } from '../../src/theme';
import { Button, Card, Row, Screen, Text } from '../../src/ui';
import { HealthCard } from '../../src/health-card';

export default function MeScreen() {
  const { t, me, token, keep, signOut, deleteAccount } = useStore();
  const colors = useColors();
  const [asking, setAsking] = useState<'signOut' | 'delete' | null>(null);
  const profile = me?.profile;
  if (!profile) return null;
  const summary = [
    t.goals[profile.goal],
    t.places[profile.place],
    `${t.fields.days}: ${profile.daysPerWeek}`,
  ];

  return (
    <Screen>
      <Text size="title">{t.me.title}</Text>
      <Card>
        <Text size="heading">{t.me.plan}</Text>
        <Text color={colors.muted}>{summary.join(' · ')}</Text>
        <Button label={t.me.edit} onPress={() => router.push('/plan')} />
      </Card>
      <HealthCard />
      <Card>
        <LanguageChoice label={t.me.language} />
      </Card>
      <Card>
        <Text size="heading">{t.me.account}</Text>
        {me.email ? (
          <Text color={colors.muted}>{me.email}</Text>
        ) : (
          <>
            <Text color={colors.muted}>{t.me.accountHint}</Text>
            <LoginFields fresh label={t.me.keep} submit={keep} />
          </>
        )}
        {asking ? (
          <>
            <Text accessibilityLiveRegion="polite">
              {asking === 'delete' ? t.me.deleteWarning : t.me.signOutWarning}
            </Text>
            <Row>
              <Button kind="plain" label={t.common.cancel} onPress={() => setAsking(null)} />
              <Button
                kind="danger"
                label={asking === 'delete' ? t.me.deleteConfirm : t.me.signOut}
                onPress={asking === 'delete' ? deleteAccount : signOut}
              />
            </Row>
          </>
        ) : (
          <>
            <Button
              kind="plain"
              label={t.me.export}
              onPress={async () => shareData(await api.export(token!))}
            />
            <Button
              kind="plain"
              label={t.me.signOut}
              onPress={() => (me.email ? signOut() : setAsking('signOut'))}
            />
            <Button kind="danger" label={t.me.delete} onPress={() => setAsking('delete')} />
          </>
        )}
      </Card>
      <Text size="small" color={colors.muted}>
        {t.welcome.medical}
      </Text>
      <Text size="small" color={colors.muted}>
        {t.me.licence}
      </Text>
      <Button
        kind="plain"
        label={t.me.source}
        onPress={() => Linking.openURL('https://github.com/usmhic/besa7a')}
      />
    </Screen>
  );
}
