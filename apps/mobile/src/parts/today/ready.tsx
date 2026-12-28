import { FEELS } from '@besa7a/core';
import { StyleSheet, View } from 'react-native';
import { number, sleep } from '@/domain/format';
import { Segments } from '@/native/segments';
import { type SegmentsProps } from '@/native/types';
import { useStore } from '@/state/store';
import { Card, Icon, type IconName, Row, space, Text, useColors } from '@/ui';

/** How the body is doing, in a few words, and why. */
export function Ready() {
  const { t, today, locale, update } = useStore();
  const colors = useColors();
  const { ready, signals, feel } = today!;
  const facts: [IconName, string][] = [];
  if (signals.sleepMinutes) facts.push(['moon', sleep(signals.sleepMinutes, t)]);
  if (signals.restingHr) facts.push(['heart', number(Math.round(signals.restingHr), locale)]);
  if (signals.steps) facts.push(['steps', number(signals.steps, locale)]);
  return (
    <Card>
      <View>
        <Text size="heading">{t.ready[ready.level]}</Text>
        <Text color={colors.muted}>
          {ready.reasons.map((reason) => t.reasons[reason]).join(' ')}
        </Text>
      </View>
      {facts.length > 0 ? (
        <Row style={styles.facts}>
          {facts.map(([icon, text]) => (
            <Row key={icon} style={styles.fact}>
              <Icon name={icon} color={colors.muted} size={18} />
              <Text size="strong">{text}</Text>
            </Row>
          ))}
        </Row>
      ) : null}
      {signals.sleepMinutes ? null : (
        <Quick
          label={t.sleepTitle}
          options={SLEEPS.map(([value]) => ({ value, label: t.sleeps[value] }))}
          selected={null}
          onSelect={(value) => void update({ sleepMinutes: new Map(SLEEPS).get(value) })}
        />
      )}
      <Quick
        label={t.feelTitle}
        options={FEELS.map((value) => ({ value, label: t.feels[value] }))}
        selected={feel ?? null}
        onSelect={(value) => void update({ feel: value })}
      />
    </Card>
  );
}

/** Rough answers are enough: only the difference between short and fine changes the day. */
const SLEEPS: ['bad' | 'short' | 'good', number][] = [
  ['bad', 270],
  ['short', 330],
  ['good', 450],
];

/** One question, one tap, all answers in a row. */
function Quick<T extends string>(props: SegmentsProps<T>) {
  const colors = useColors();
  return (
    <View style={styles.quick}>
      <Text size="small" color={colors.muted}>
        {props.label}
      </Text>
      <Segments {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  fact: { gap: space.s },
  quick: { gap: space.s },
});
