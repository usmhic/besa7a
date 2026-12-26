import {
  Host,
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { tapped } from '../haptics';
import { useColors } from '../theme';
import { useLayoutDirection } from './host';
import type { SegmentsProps } from './types';

export function Segments<T extends string | number>(props: SegmentsProps<T>) {
  return (
    <Host
      matchContents={{ vertical: true }}
      layoutDirection={useLayoutDirection()}
      style={{ alignSelf: 'stretch', minHeight: 48 }}
    >
      <SegmentRow {...props} />
    </Host>
  );
}

/** For inside a form, which has its own host. */
export function SegmentRow<T extends string | number>(props: SegmentsProps<T>) {
  const colors = useColors();
  return (
    <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
      {props.options.map(({ value, label }) => (
        <SegmentedButton
          key={value}
          selected={value === props.selected}
          onClick={() => {
            tapped();
            props.onSelect(value);
          }}
          colors={{ activeContainerColor: colors.primary, activeContentColor: colors.onPrimary }}
        >
          <SegmentedButton.Label>
            <Text style={{ typography: 'labelMedium', textAlign: 'center' }}>{label}</Text>
          </SegmentedButton.Label>
        </SegmentedButton>
      ))}
    </SingleChoiceSegmentedButtonRow>
  );
}
