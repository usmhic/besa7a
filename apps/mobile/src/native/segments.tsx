import { Pressable, StyleSheet, View } from 'react-native';
import type { SegmentsProps } from './types';
import { Text } from '@/ui/text';
import { space, useColors } from '@/ui/theme';

export function Segments<T extends string | number>(props: SegmentsProps<T>) {
  const colors = useColors();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={props.label}>
      {props.options.map(({ value, label }) => {
        const on = props.selected === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            aria-checked={on}
            onPress={() => props.onSelect(value)}
            style={[styles.option, { backgroundColor: on ? colors.primary : colors.soft }]}
          >
            <Text size="small" center color={on ? colors.onPrimary : colors.ink}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s },
  option: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 4,
  },
});
