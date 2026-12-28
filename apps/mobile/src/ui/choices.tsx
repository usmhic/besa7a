import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './text';
import { space, useColors } from './theme';

interface ChoicesProps<T extends string | number> {
  label?: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onPress: (value: T) => void;
  /** Several can be on at once. */
  multiple?: boolean;
}

export function Choices<T extends string | number>(props: ChoicesProps<T>) {
  const colors = useColors();
  return (
    <View style={styles.group}>
      {props.label ? <Text size="strong">{props.label}</Text> : null}
      <View
        style={styles.choices}
        accessibilityRole={props.multiple ? undefined : 'radiogroup'}
        accessibilityLabel={props.label}
      >
        {props.options.map(({ value, label }) => {
          const on = props.selected.includes(value);
          return (
            <Pressable
              key={value}
              accessibilityRole={props.multiple ? 'checkbox' : 'radio'}
              aria-checked={on}
              onPress={() => props.onPress(value)}
              style={[
                styles.choice,
                {
                  backgroundColor: on ? colors.primary : colors.surface,
                  borderColor: on ? colors.primary : colors.line,
                },
              ]}
            >
              <Text size="strong" color={on ? colors.onPrimary : colors.ink}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.s },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  choice: {
    minHeight: 46,
    justifyContent: 'center',
    borderRadius: 23,
    borderWidth: 1,
    paddingHorizontal: 18,
  },
});
