import { Button, Host, ProgressView, Text } from '@expo/ui/swift-ui';
import {
  buttonBorderShape,
  buttonStyle,
  controlSize,
  disabled as disabledIf,
  font,
  foregroundStyle,
  frame,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useLayoutDirection } from './host';
import type { PressProps } from './types';

export function Press({ label, onPress, color, fill, disabled, busy }: PressProps) {
  const wide = frame({ maxWidth: Infinity, minHeight: 28 });
  return (
    <Host
      matchContents={{ vertical: true }}
      layoutDirection={useLayoutDirection()}
      style={{ alignSelf: 'stretch', minHeight: 50 }}
    >
      <Button
        onPress={onPress}
        modifiers={[
          buttonStyle(fill ? 'borderedProminent' : 'bordered'),
          buttonBorderShape('capsule'),
          controlSize('large'),
          tint(fill ?? color),
          disabledIf(disabled || busy),
        ]}
      >
        {busy ? (
          <ProgressView modifiers={[wide]} />
        ) : (
          <Text
            modifiers={[
              font({ textStyle: 'body', weight: 'semibold' }),
              ...(disabled ? [] : [foregroundStyle(color)]),
              wide,
            ]}
          >
            {label}
          </Text>
        )}
      </Button>
    </Host>
  );
}
