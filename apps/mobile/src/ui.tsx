import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as NativeText,
  TextInput,
  View,
  type TextProps,
  type TextInputProps,
  type ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorKey } from './api';
import { useStore } from './store';
import { brand, fonts, radius, space, useColors } from './theme';

const SIZES = {
  title: { fontSize: 30, lineHeight: 42, fontFamily: fonts.bold },
  heading: { fontSize: 21, lineHeight: 32, fontFamily: fonts.bold },
  strong: { fontSize: 16, lineHeight: 26, fontFamily: fonts.medium },
  body: { fontSize: 16, lineHeight: 26, fontFamily: fonts.regular },
  small: { fontSize: 14, lineHeight: 22, fontFamily: fonts.regular },
};

interface AppTextProps extends TextProps {
  size?: keyof typeof SIZES;
  color?: string;
  center?: boolean;
}

/** Text that follows the app's language, whatever the phone's own direction is. */
export function Text({ size = 'body', color, center, style, ...props }: AppTextProps) {
  const { rtl } = useStore();
  const colors = useColors();
  return (
    <NativeText
      {...props}
      accessibilityRole={
        props.accessibilityRole ?? (size === 'title' || size === 'heading' ? 'header' : undefined)
      }
      style={[
        SIZES[size],
        {
          color: color ?? colors.ink,
          textAlign: center ? 'center' : rtl ? 'right' : 'left',
          writingDirection: rtl ? 'rtl' : 'ltr',
        },
        style,
      ]}
    />
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rtl } = useStore();
  const direction = rtl ? 'rtl' : 'ltr';
  return (
    <View style={[styles.fill, { backgroundColor: colors.background, direction }]}>
      <ScrollView
        style={styles.fill}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.l }]}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

export const Card = ({ style, ...props }: ViewProps) => {
  const colors = useColors();
  return (
    <View
      {...props}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }, style]}
    />
  );
};

export const Row = ({ style, ...props }: ViewProps) => (
  <View {...props} style={[styles.row, style]} />
);

interface ButtonProps {
  label: string;
  onPress: () => unknown;
  /** The `onDark` ones sit on aubergine, in light and dark mode alike. */
  kind?: 'primary' | 'plain' | 'danger' | 'onDark' | 'onDarkPlain';
  disabled?: boolean;
}

/** Shows that it is working, blocks a second tap, and says what went wrong. */
export function Button({ label, onPress, kind = 'primary', disabled }: ButtonProps) {
  const colors = useColors();
  const { t } = useStore();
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
  const color = {
    primary: colors.onPrimary,
    plain: colors.ink,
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
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || busy, busy }}
        disabled={disabled || busy}
        onPress={press}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: fills[kind] },
          { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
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
    </View>
  );
}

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

export function Field({
  label,
  suffix,
  style,
  ...props
}: TextInputProps & { label: string; suffix?: string }) {
  const colors = useColors();
  const { rtl } = useStore();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.group, styles.stretch, style]}>
      <Text size="strong">{label}</Text>
      <Row
        style={[
          styles.field,
          { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.line },
        ]}
      >
        <TextInput
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}
        />
        {suffix ? <Text color={colors.muted}>{suffix}</Text> : null}
      </Row>
    </View>
  );
}

/** Reads "71,5" and Arabic digits as people type them. */
export function toNumber(text: string): number {
  const latin = text
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[,٫]/, '.')
    .trim();
  return latin === '' ? NaN : Number(latin);
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stretch: { flexGrow: 1, flexShrink: 1 },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.l,
    paddingBottom: space.xl,
    gap: space.l,
  },
  footer: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.l,
    paddingTop: space.s,
    gap: space.s,
  },
  card: { borderRadius: radius, borderWidth: 1, padding: space.l, gap: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  button: {
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    justifyContent: 'center',
  },
  group: { gap: space.s },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  choice: {
    minHeight: 46,
    justifyContent: 'center',
    borderRadius: 23,
    borderWidth: 1,
    paddingHorizontal: 18,
  },
  field: { minHeight: 54, borderRadius: 16, borderWidth: 1, paddingHorizontal: space.m },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    fontFamily: fonts.regular,
    fontSize: 17,
    // The frame around the field shows the focus instead.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
});
