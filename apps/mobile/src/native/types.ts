import type { ReactNode } from 'react';

/**
 * What the screens may ask of a phone's own controls. Each control has three files with one interface:
 * `.ios` draws it with SwiftUI, `.android` with Jetpack Compose, and the plain one is for browsers.
 */
export interface PressProps {
  label: string;
  onPress: () => void;
  /** Colour of the label. */
  color: string;
  /** Colour behind it. Without one the button is quiet. */
  fill?: string;
  disabled: boolean;
  busy: boolean;
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

export interface SegmentsProps<T extends string | number> {
  label: string;
  options: readonly Option<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
}

export interface SectionProps {
  title?: string;
  /** Small text under the section. */
  footer?: string;
  children: ReactNode;
}

export interface PickProps<T extends string | number> {
  /** Not needed when the section's title already asks the question. */
  label?: string;
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  /** Shows every option instead of a menu. */
  open?: boolean;
}

export interface ToggleProps {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export interface NumberFieldProps {
  label: string;
  suffix?: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  decimal?: boolean;
  /** Nothing to type after this one, so the keyboard can go. */
  last?: boolean;
  maxLength: number;
}

export interface ActionProps {
  label: string;
  onPress: () => unknown;
  danger?: boolean;
  disabled?: boolean;
}

export interface LineProps {
  label: string;
  value: string;
}
