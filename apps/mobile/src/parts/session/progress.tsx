import { type Step } from '@besa7a/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { fill } from '@/domain/format';
import { useStore } from '@/state/store';
import { Icon, Row, space, Text, useColors } from '@/ui';

export function Progress(props: {
  steps: Step[];
  index: number;
  rounds: number;
  onClose: () => void;
}) {
  const { steps, index, rounds, onClose } = props;
  const { t } = useStore();
  const colors = useColors();
  const step = steps[index];
  const title =
    step?.kind !== 'exercise'
      ? t.move.rest
      : step.finisher
        ? t.move.finisher
        : fill(t.move.roundOf, { n: step.round, total: rounds });
  return (
    <View style={styles.top}>
      <Row>
        <Text size="strong" style={styles.fill} accessibilityLiveRegion="polite">
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
          hitSlop={8}
          onPress={onClose}
          style={[styles.close, { backgroundColor: colors.soft }]}
        >
          <Icon name="close" color={colors.ink} size={20} />
        </Pressable>
      </Row>
      <Row style={styles.bars} aria-hidden>
        {steps.map((one, at) =>
          one.kind === 'exercise' ? (
            <View
              key={at}
              style={[styles.bar, { backgroundColor: at <= index ? colors.primary : colors.line }]}
            />
          ) : (
            // Rounds stand apart.
            <View key={at} style={styles.gap} />
          ),
        )}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  top: { gap: space.m },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bars: { gap: 4 },
  bar: { flex: 1, height: 6, borderRadius: 3 },
  gap: { width: 6 },
});
