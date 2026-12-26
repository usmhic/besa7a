import {
  Button,
  CircularProgressIndicator,
  FilledTonalButton,
  Host,
  Text,
} from '@expo/ui/jetpack-compose';
import { defaultMinSize, fillMaxWidth, size } from '@expo/ui/jetpack-compose/modifiers';
import { useLayoutDirection } from './host';
import type { PressProps } from './types';

export function Press({ label, onPress, color, fill, disabled, busy }: PressProps) {
  const Kind = fill ? Button : FilledTonalButton;
  return (
    <Host
      matchContents={{ vertical: true }}
      layoutDirection={useLayoutDirection()}
      style={{ alignSelf: 'stretch', minHeight: 52 }}
    >
      <Kind
        onClick={onPress}
        enabled={!disabled && !busy}
        // A quiet button is a veil of its own label's colour: right on paper and on aubergine.
        colors={{ containerColor: fill ?? `${color}1a`, contentColor: color }}
        modifiers={[fillMaxWidth(), defaultMinSize({ minHeight: 52 })]}
      >
        {busy ? (
          <CircularProgressIndicator color={color} modifiers={[size(22, 22)]} />
        ) : (
          <Text style={{ typography: 'titleMedium', textAlign: 'center' }}>{label}</Text>
        )}
      </Kind>
    </Host>
  );
}
