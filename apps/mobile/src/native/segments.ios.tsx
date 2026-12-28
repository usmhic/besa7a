import { Host, Picker, Text } from '@expo/ui/swift-ui';
import {
  accessibilityLabel,
  controlSize,
  labelsHidden,
  pickerStyle,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import { useLayoutDirection } from './host';
import type { SegmentsProps } from './types';
import { tapped } from '@/device/haptics';

export function Segments<T extends string | number>(props: SegmentsProps<T>) {
  return (
    <Host
      matchContents={{ vertical: true }}
      layoutDirection={useLayoutDirection()}
      style={{ alignSelf: 'stretch', minHeight: 40 }}
    >
      <Picker
        label={props.label}
        selection={props.selected}
        onSelectionChange={(value) => {
          tapped();
          props.onSelect(value as T);
        }}
        modifiers={[
          pickerStyle('segmented'),
          controlSize('large'),
          labelsHidden(),
          accessibilityLabel(props.label),
        ]}
      >
        {props.options.map(({ value, label }) => (
          <Text key={value} modifiers={[tag(value)]}>
            {label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
