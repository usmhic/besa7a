import { Children, type ReactNode, type Ref, useImperativeHandle, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Row } from './card';
import { Text } from './text';
import { brand, space, useColors } from './theme';
import { errorKey } from '@/api';
import { Press } from '@/native/press';
import { useLanguage } from '@/state/store';

/** Buttons side by side, all as wide, also when one of them says what went wrong. */
export const Buttons = ({ children }: { children: ReactNode }) => (
  <Row style={styles.buttons}>
    {Children.map(children, (button) => (
      <View style={styles.fill}>{button}</View>
    ))}
  </Row>
);

export interface ButtonRef {
  press: () => void;
}

interface ButtonProps {
  /** Lets the keyboard's own key do the same as a tap. */
  ref?: Ref<ButtonRef>;
  label: string;
  onPress: () => unknown;
  /** The `onDark` ones sit on aubergine, in light and dark mode alike. */
  kind?: 'primary' | 'plain' | 'danger' | 'onDark' | 'onDarkPlain';
  disabled?: boolean;
}

/** Shows that it is working, blocks a second tap, and says what went wrong. */
export function Button({ ref, label, onPress, kind = 'primary', disabled }: ButtonProps) {
  const colors = useColors();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const press = async () => {
    setBusy(true);
    setError(null);
    try {
      await onPress();
    } catch (problem) {
      setError(t.errors[errorKey(problem)]);
    } finally {
      setBusy(false);
    }
  };
  useImperativeHandle(ref, () => ({ press: () => void (disabled || busy || press()) }));
  const color = {
    primary: colors.onPrimary,
    plain: colors.primary,
    danger: colors.danger,
    onDark: brand.ink,
    onDarkPlain: '#ffffff',
  }[kind];
  const fills: Partial<Record<typeof kind, string>> = {
    primary: colors.primary,
    onDark: brand.lime,
  };
  return (
    <View style={styles.stretch}>
      {error ? (
        <Text size="small" color={colors.danger} center accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Press
        label={label}
        onPress={() => void press()}
        color={color}
        fill={fills[kind]}
        disabled={disabled ?? false}
        busy={busy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stretch: { flexGrow: 1, flexShrink: 1, gap: space.s },
  buttons: { alignItems: 'flex-end' },
});
