import { Children, type ComponentRef, type ReactNode, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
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
import { Press } from './native/press';
import { useLanguage } from './store';
import { brand, radius, space, type, useColors } from './theme';

interface AppTextProps extends TextProps {
  size?: keyof typeof type;
  color?: string;
  center?: boolean;
}

/** Text that follows the app's language, whatever the phone's own direction is. */
export function Text({ size = 'body', color, center, style, ...props }: AppTextProps) {
  const { rtl } = useLanguage();
  const colors = useColors();
  return (
    <NativeText
      {...props}
      accessibilityRole={
        props.accessibilityRole ?? (size === 'title' || size === 'heading' ? 'header' : undefined)
      }
      style={[
        type[size],
        {
          color: color ?? colors.ink,
          // Phones read 'left' as the side where a line starts; browsers do not.
          textAlign: center ? 'center' : rtl && Platform.OS === 'web' ? 'right' : 'left',
          writingDirection: rtl ? 'rtl' : 'ltr',
        },
        style,
      ]}
    />
  );
}

interface PageProps {
  children: ReactNode;
  /** Stays in place under the content. */
  footer?: ReactNode;
  /** Set by screens without a native header, which already keeps clear of the notch. */
  bare?: boolean;
}

/** A page that does not scroll by itself: for forms, which do. */
export function Page({ children, footer, bare = Platform.OS === 'web' }: PageProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rtl } = useLanguage();
  return (
    <KeyboardAvoidingView
      enabled={footer != null && Platform.OS !== 'web'}
      behavior="padding"
      style={[
        styles.fill,
        {
          backgroundColor: colors.background,
          direction: rtl ? 'rtl' : 'ltr',
          paddingTop: bare ? insets.top + space.m : 0,
        },
      ]}
    >
      {children}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Screen(props: PageProps & { onRefresh?: () => Promise<void> }) {
  const { children, onRefresh, ...page } = props;
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void onRefresh!()
      .catch(() => undefined)
      .finally(() => setRefreshing(false));
  };
  const { rtl } = useLanguage();
  const colors = useColors();
  // The iPhone shrinks its large title only for a list that is the first thing on the page.
  const alone = Platform.OS !== 'web' && !page.footer && !page.bare;
  const list = (
    <ScrollView
      style={[
        styles.fill,
        alone && { backgroundColor: colors.background, direction: rtl ? 'rtl' : 'ltr' },
      ]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh && Platform.OS !== 'web' ? (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        ) : undefined
      }
      contentContainerStyle={styles.content}
    >
      {children}
    </ScrollView>
  );
  return alone ? list : <Page {...page}>{list}</Page>;
}

/** The name of a page. On phones the native header says it. */
export const PageTitle = ({ children }: { children: string }) =>
  Platform.OS === 'web' ? <Text size="title">{children}</Text> : null;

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

/** Buttons side by side, all as wide, also when one of them says what went wrong. */
export const Buttons = ({ children }: { children: ReactNode }) => (
  <Row style={styles.buttons}>
    {Children.map(children, (button) => (
      <View style={styles.fill}>{button}</View>
    ))}
  </Row>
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
  const { rtl } = useLanguage();
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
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
    paddingTop: space.s,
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
  buttons: { alignItems: 'flex-end' },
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
    ...type.body,
    lineHeight: undefined,
    // The frame around the field shows the focus instead.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
});
