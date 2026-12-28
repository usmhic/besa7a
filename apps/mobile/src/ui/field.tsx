import { type ComponentRef, type Ref, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { Row } from './card';
import { Text } from './text';
import { space, type, useColors } from './theme';
import { useLanguage } from '@/state/store';

export type FieldRef = ComponentRef<typeof TextInput>;

export function Field({
  ref,
  label,
  suffix,
  style,
  ...props
}: TextInputProps & { ref?: Ref<FieldRef>; label: string; suffix?: string }) {
  const colors = useColors();
  const { rtl } = useLanguage();
  const [focused, setFocused] = useState(false);
  const input = useRef<FieldRef>(null);
  useImperativeHandle(ref, () => input.current!);
  return (
    <View style={[styles.group, styles.stretch, style]}>
      <Text size="strong" onPress={() => input.current?.focus()}>
        {label}
      </Text>
      <Row
        style={[
          styles.field,
          { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.line },
        ]}
      >
        <TextInput
          ref={input}
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={[styles.input, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}
        />
        {suffix ? <Text color={colors.muted}>{suffix}</Text> : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  stretch: { flexGrow: 1, flexShrink: 1 },
  group: { gap: space.s },
  field: { minHeight: 54, borderRadius: 16, borderWidth: 1, paddingHorizontal: space.m },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    ...type.body,
    lineHeight: undefined,
    // The frame around the field shows the focus instead.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
});
