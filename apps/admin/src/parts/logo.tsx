import arabicOnDark from '../../../../brand/logo-ar-dark.svg';
import arabic from '../../../../brand/logo-ar.svg';
import latinOnDark from '../../../../brand/logo-dark.svg';
import latin from '../../../../brand/logo.svg';
import { useLanguage } from '../state/language';

/** In the script people read. `onDark` for a place that is dark in both themes. */
export function Logo({ onDark = false }: { onDark?: boolean }) {
  const { locale } = useLanguage();
  const [light, dark] = locale === 'ar' ? [arabic, arabicOnDark] : [latin, latinOnDark];
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={dark} />
      <img className="logo" src={onDark ? dark : light} alt="Besa7a" />
    </picture>
  );
}
