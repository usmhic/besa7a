import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import type {
  ActionProps,
  LineProps,
  NumberFieldProps,
  PickProps,
  SectionProps,
  ToggleProps,
} from './types';
import { useLanguage } from '@/state/store';
import { Card, Row } from '@/ui/card';
import { Choices } from '@/ui/choices';
import { Field } from '@/ui/field';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/text';
import { space, useColors } from '@/ui/theme';
import { useLayout } from '@/ui/use-layout';

/** Fills the page and scrolls by itself, as forms do on phones. */
export const Form = ({ children }: { children: ReactNode }) => (
  <ScrollView style={styles.fill} contentContainerStyle={[styles.content, useLayout().one]}>
    {children}
  </ScrollView>
);

export function Section({ title, footer, children }: SectionProps) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      {title ? <Text size="heading">{title}</Text> : null}
      <Card>{children}</Card>
      {footer ? (
        <Text size="small" color={colors.muted}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export function Pick<T extends string | number>(props: PickProps<T>) {
  const colors = useColors();
  if (!props.open) {
    return (
      <Choices
        label={props.label}
        options={props.options}
        selected={[props.selected]}
        onPress={props.onSelect}
      />
    );
  }
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={props.label} style={styles.rows}>
      {props.options.map(({ value, label }, index) => {
        const on = value === props.selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            aria-checked={on}
            onPress={() => props.onSelect(value)}
            style={[styles.option, index > 0 && { borderTopWidth: 1, borderColor: colors.line }]}
          >
            <Text size={on ? 'strong' : 'body'} style={styles.fill}>
              {label}
            </Text>
            {on ? <Icon name="check" color={colors.primary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ label, on, onChange }: ToggleProps) {
  const { rtl } = useLanguage();
  const colors = useColors();
  return (
    <Row>
      <Text style={styles.fill}>{label}</Text>
      <View style={rtl && styles.mirrored}>
        <Switch
          accessibilityLabel={label}
          value={on}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.line }}
          // Only browsers know this one; without it the knob is green.
          {...{ activeThumbColor: colors.onPrimary }}
        />
      </View>
    </Row>
  );
}

export const NumberField = (props: NumberFieldProps) => (
  <Field
    label={props.label}
    suffix={props.suffix}
    placeholder={props.placeholder}
    value={props.value}
    onChangeText={props.onChange}
    inputMode={props.decimal ? 'decimal' : 'numeric'}
    maxLength={props.maxLength}
  />
);

export function Action({ label, onPress, danger, disabled }: ActionProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => void onPress()}
      style={({ pressed }) => [styles.action, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <Text size="strong" color={danger ? colors.danger : colors.primary}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Line({ label, value }: LineProps) {
  const colors = useColors();
  return (
    <Row style={styles.line}>
      <Text>{label}</Text>
      <Text color={colors.muted} style={styles.value}>
        {value}
      </Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The browser's switch only knows left to right.
  mirrored: { direction: 'ltr', transform: [{ scaleX: -1 }] },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: space.xl,
    gap: space.xl,
  },
  section: { gap: space.s },
  // The card's own padding is enough above the first row and below the last.
  rows: { marginVertical: -space.s },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.m },
  action: { minHeight: 32, justifyContent: 'center' },
  line: { justifyContent: 'space-between' },
  value: { flexShrink: 1 },
});
