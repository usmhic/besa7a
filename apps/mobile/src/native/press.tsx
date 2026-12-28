import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import type { PressProps } from './types';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';

export function Press({ label, onPress, color, fill, disabled, busy }: PressProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: fill, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text size="strong" color={color} center>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    justifyContent: 'center',
  },
});
