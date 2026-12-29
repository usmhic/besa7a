import { Platform, StyleSheet, View } from 'react-native';
import { dayName, fill } from '@/domain/format';
import { Care } from '@/parts/today/care';
import { Eat } from '@/parts/today/eat';
import { Move } from '@/parts/today/move';
import { Notice } from '@/parts/today/notice';
import { NowCard } from '@/parts/today/now';
import { Ready } from '@/parts/today/ready';
import { useStore } from '@/state/store';
import { Button, Columns, Mark, Row, Screen, Text, useColors } from '@/ui';

export default function Today() {
  const { t, today, locale, offline, refresh } = useStore();
  const colors = useColors();
  if (!today) {
    return (
      <Screen>
        <Text color={colors.muted}>{offline ? t.errors.network : t.common.loading}</Text>
        {offline ? <Button label={t.common.retry} onPress={refresh} /> : null}
      </Screen>
    );
  }
  const date = dayName(today.date, locale, 'long');
  return (
    <Screen wide onRefresh={refresh}>
      {Platform.OS === 'web' ? (
        <Row>
          <Mark size={44} />
          <View style={styles.fill}>
            <Text size="heading">{t.greeting}</Text>
            <Text size="small" color={colors.muted}>
              {date}
            </Text>
          </View>
        </Row>
      ) : (
        <Text color={colors.muted}>{date}</Text>
      )}
      {offline ? (
        <Text size="small" color={colors.muted} accessibilityLiveRegion="polite">
          {t.common.offline}
        </Text>
      ) : null}
      <Notice />
      <Columns
        main={
          <>
            <NowCard />
            <Ready />
            <Care />
          </>
        }
        side={
          <>
            <Move />
            <Eat />
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
});
