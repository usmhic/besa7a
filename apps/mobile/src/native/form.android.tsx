import { FieldGroup, Host } from '@expo/ui';
import {
  Column,
  LazyColumn,
  OutlinedTextField,
  RadioButton,
  Row,
  Switch,
  Text,
  useNativeState,
} from '@expo/ui/jetpack-compose';
import {
  background,
  clickable,
  defaultMinSize,
  fillMaxSize,
  fillMaxWidth,
  selectable,
  selectableGroup,
  toggleable,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { useBrandHost } from './host';
import { SegmentRow } from './segments.android';
import type {
  ActionProps,
  LineProps,
  NumberFieldProps,
  PickProps,
  SectionProps,
  ToggleProps,
} from './types';
import { useColors } from '@/ui/theme';
import { useLayout } from '@/ui/use-layout';

/**
 * The grouped cards of the Android settings. Not `FieldGroup` itself: it only knows the sections written
 * directly inside it, and ours come in components such as `TrainFields`.
 */
export function Form({ children }: { children: ReactNode }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  // The whole width scrolls; only what is in it stays in the middle.
  const side = Math.max(16, (width - useLayout().one.maxWidth) / 2);
  return (
    <Host style={{ flex: 1 }} {...useBrandHost()}>
      <LazyColumn
        verticalArrangement={{ spacedBy: 24 }}
        contentPadding={{ start: side, end: side, top: 16, bottom: 16 }}
        modifiers={[fillMaxSize(), background(colors.background)]}
      >
        {children}
      </LazyColumn>
    </Host>
  );
}

export function Section({ title, footer, children }: SectionProps) {
  const colors = useColors();
  return (
    <FieldGroup.Section title={title}>
      {children}
      {footer ? (
        <FieldGroup.SectionFooter>
          <Text color={colors.muted} style={{ typography: 'bodySmall' }}>
            {footer}
          </Text>
        </FieldGroup.SectionFooter>
      ) : null}
    </FieldGroup.Section>
  );
}

const Label = ({ children, color }: { children: string; color?: string }) => (
  <Text color={color} style={{ typography: 'bodyLarge' }}>
    {children}
  </Text>
);

export function Pick<T extends string | number>(props: PickProps<T>) {
  const colors = useColors();
  if (!props.open) {
    return (
      <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
        {props.label ? <Label>{props.label}</Label> : null}
        <SegmentRow {...props} label={props.label ?? ''} />
      </Column>
    );
  }
  return (
    <Column modifiers={[fillMaxWidth(), selectableGroup()]}>
      {props.label ? <Label>{props.label}</Label> : null}
      {props.options.map(({ value, label }) => (
        <Row
          key={value}
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: 12 }}
          modifiers={[
            fillMaxWidth(),
            defaultMinSize({ minHeight: 52 }),
            selectable(value === props.selected, () => props.onSelect(value), 'radioButton'),
          ]}
        >
          <RadioButton
            selected={value === props.selected}
            colors={{ selectedColor: colors.primary }}
          />
          <Label>{label}</Label>
        </Row>
      ))}
    </Column>
  );
}

export function Toggle({ label, on, onChange }: ToggleProps) {
  const colors = useColors();
  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxWidth(),
        defaultMinSize({ minHeight: 40 }),
        toggleable(on, () => onChange(!on), { role: 'switch' }),
      ]}
    >
      <Text style={{ typography: 'bodyLarge' }} modifiers={[weight(1)]}>
        {label}
      </Text>
      <Switch
        value={on}
        colors={{ checkedTrackColor: colors.primary, checkedThumbColor: colors.onPrimary }}
      />
    </Row>
  );
}

export function NumberField(props: NumberFieldProps) {
  const colors = useColors();
  const text = useNativeState(props.value);
  return (
    <OutlinedTextField
      value={text}
      onValueChange={props.onChange}
      maxLength={props.maxLength}
      singleLine
      keyboardOptions={{
        keyboardType: props.decimal ? 'decimal' : 'number',
        imeAction: props.last ? 'done' : 'next',
      }}
      colors={{
        focusedIndicatorColor: colors.primary,
        focusedLabelColor: colors.primary,
        cursorColor: colors.primary,
      }}
      modifiers={[fillMaxWidth()]}
    >
      <OutlinedTextField.Label>
        <Text>{props.label}</Text>
      </OutlinedTextField.Label>
      <OutlinedTextField.Placeholder>
        <Text>{props.placeholder}</Text>
      </OutlinedTextField.Placeholder>
      {props.suffix ? (
        <OutlinedTextField.Suffix>
          <Text>{props.suffix}</Text>
        </OutlinedTextField.Suffix>
      ) : null}
    </OutlinedTextField>
  );
}

export function Action({ label, onPress, danger, disabled }: ActionProps) {
  const colors = useColors();
  const color = disabled ? colors.muted : danger ? colors.danger : colors.primary;
  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxWidth(),
        defaultMinSize({ minHeight: 40 }),
        ...(disabled ? [] : [clickable(() => void onPress())]),
      ]}
    >
      <Label color={color}>{label}</Label>
    </Row>
  );
}

export function Line({ label, value }: LineProps) {
  const colors = useColors();
  return (
    <Row verticalAlignment="center" modifiers={[fillMaxWidth(), defaultMinSize({ minHeight: 40 })]}>
      <Text style={{ typography: 'bodyLarge' }} modifiers={[weight(1)]}>
        {label}
      </Text>
      <Label color={colors.muted}>{value}</Label>
    </Row>
  );
}
