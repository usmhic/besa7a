import { Image, useColorScheme } from 'react-native';
import { useLanguage } from '@/state/store';

/** The drawings of brand/, made by scripts/brand.mjs, and how wide each is for its height. */
const LOGOS = {
  latin: {
    light: require('../../assets/logo.png'),
    dark: require('../../assets/logo-dark.png'),
    ratio: 367 / 100,
  },
  arabic: {
    light: require('../../assets/logo-ar.png'),
    dark: require('../../assets/logo-ar-dark.png'),
    ratio: 344 / 100,
  },
};

/** The plate and the name, in the script people read. `onDark` when what is behind is always dark. */
export function Logo({ height, onDark = false }: { height: number; onDark?: boolean }) {
  const { rtl } = useLanguage();
  const isDark = useColorScheme() === 'dark';
  const { ratio, light, dark } = LOGOS[rtl ? 'arabic' : 'latin'];
  return (
    <Image
      source={isDark || onDark ? dark : light}
      alt={rtl ? 'بصحّة' : 'Besa7a'}
      resizeMode="contain"
      style={{ height, width: height * ratio, alignSelf: 'flex-start' }}
    />
  );
}
