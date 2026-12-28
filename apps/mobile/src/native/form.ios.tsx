import {
  Button,
  Form as SwiftForm,
  Host,
  HStack,
  LabeledContent,
  Picker,
  Section as SwiftSection,
  Text,
  TextField,
  Toggle as SwiftToggle,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/swift-ui';
import {
  contentShape,
  disabled as disabledIf,
  foregroundStyle,
  keyboardType,
  labelsHidden,
  listRowBackground,
  multilineTextAlignment,
  onTapGesture,
  pickerStyle,
  scrollContentBackground,
  scrollDismissesKeyboard,
  shapes,
  tag,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useRef, type ReactNode } from 'react';
import { useLayoutDirection } from './host';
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

/** The grouped list of the Settings app. */
export function Form({ children }: { children: ReactNode }) {
  const colors = useColors();
  const { maxWidth } = useLayout().one;
  return (
    <Host
      style={{ flex: 1, width: '100%', maxWidth, alignSelf: 'center' }}
      layoutDirection={useLayoutDirection()}
    >
      <SwiftForm
        modifiers={[
          scrollContentBackground('hidden'),
          scrollDismissesKeyboard('interactively'),
          tint(colors.primary),
        ]}
      >
        {children}
      </SwiftForm>
    </Host>
  );
}

export function Section({ title, footer, children }: SectionProps) {
  const colors = useColors();
  return (
    <SwiftSection
      title={title}
      footer={footer ? <Text>{footer}</Text> : undefined}
      modifiers={[listRowBackground(colors.surface)]}
    >
      {children}
    </SwiftSection>
  );
}

export const Pick = <T extends string | number>(props: PickProps<T>) => (
  <Picker
    label={props.label ?? ''}
    selection={props.selected}
    onSelectionChange={(value) => props.onSelect(value as T)}
    modifiers={[
      pickerStyle(props.open ? 'inline' : 'menu'),
      ...(props.label ? [] : [labelsHidden()]),
    ]}
  >
    {props.options.map(({ value, label }) => (
      <Text key={value} modifiers={[tag(value)]}>
        {label}
      </Text>
    ))}
  </Picker>
);

export const Toggle = ({ label, on, onChange }: ToggleProps) => (
  <SwiftToggle label={label} isOn={on} onIsOnChange={onChange} />
);

export function NumberField(props: NumberFieldProps) {
  const text = useNativeState(props.value);
  const field = useRef<TextFieldRef>(null);
  return (
    // The whole row is the target, not only the few points of its number.
    <LabeledContent
      label={props.label}
      modifiers={[
        contentShape(shapes.rectangle()),
        onTapGesture(() => void field.current?.focus()),
      ]}
    >
      <HStack spacing={6}>
        <TextField
          ref={field}
          text={text}
          placeholder={props.placeholder}
          onTextChange={props.onChange}
          maxLength={props.maxLength}
          modifiers={[
            keyboardType(props.decimal ? 'decimal-pad' : 'numeric'),
            multilineTextAlignment('trailing'),
          ]}
        />
        {props.suffix ? <Text>{props.suffix}</Text> : null}
      </HStack>
    </LabeledContent>
  );
}

export function Action({ label, onPress, danger, disabled }: ActionProps) {
  const colors = useColors();
  return (
    <Button
      role={danger ? 'destructive' : 'default'}
      onPress={() => void onPress()}
      modifiers={[disabledIf(disabled ?? false)]}
    >
      <Text modifiers={disabled ? [] : [foregroundStyle(danger ? colors.danger : colors.primary)]}>
        {label}
      </Text>
    </Button>
  );
}

export const Line = ({ label, value }: LineProps) => (
  <LabeledContent label={label}>
    <Text>{value}</Text>
  </LabeledContent>
);
