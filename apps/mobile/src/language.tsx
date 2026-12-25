import { LOCALE_NAMES, LOCALES } from '@besa7a/core';
import { useStore } from './store';
import { Choices } from './ui';

export function LanguageChoice({ label }: { label?: string }) {
  const { locale, setLocale } = useStore();
  return (
    <Choices
      label={label}
      options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
      selected={[locale]}
      onPress={setLocale}
    />
  );
}
