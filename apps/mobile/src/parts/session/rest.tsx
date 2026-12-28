import { type ExerciseItem } from '@besa7a/core';
import { StyleSheet, View } from 'react-native';
import { fill } from '@/domain/format';
import { Ring, useCountdown } from '@/parts/countdown';
import { Exercise } from '@/parts/pictures';
import { useStore } from '@/state/store';
import { brand, Button, radius, Screen, space, Text, useLayout } from '@/ui';

export function Rest(props: {
  top: React.ReactNode;
  seconds: number;
  next: ExerciseItem | null;
  onEnd: () => void;
}) {
  const { top, seconds, next, onEnd } = props;
  const { t } = useStore();
  const { short } = useLayout();
  const left = useCountdown(seconds, true, onEnd);
  return (
    <Screen bare footer={<Button label={t.move.skip} onPress={onEnd} />}>
      {top}
      <View style={[styles.rest, short && styles.beside]}>
        <Ring left={left} total={seconds} size={short ? 150 : 200} />
        {next ? (
          <View style={styles.next}>
            <Text size="strong" color="#ffffff" center>
              {fill(t.move.upNext, { name: t.exercises[next.id][0] })}
            </Text>
            <Exercise id={next.id} width={190} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rest: {
    alignItems: 'center',
    gap: space.l,
    backgroundColor: brand.aubergine,
    borderRadius: radius,
    paddingVertical: space.xl,
    paddingHorizontal: space.l,
  },
  beside: { flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: space.m },
  next: { alignItems: 'center', gap: space.l, flexShrink: 1 },
});
