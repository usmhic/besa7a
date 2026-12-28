import { Platform, Text as NativeText, type TextProps } from 'react-native';
import { type, useColors } from './theme';
import { useLanguage } from '@/state/store';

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
