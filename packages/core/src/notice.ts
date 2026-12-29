import { LOCALES, type Locale } from './messages';

export type NoticeTexts = Partial<Record<Locale, string>>;

/** Something the people who run Besa7a tell everyone, on top of the first page. */
export interface Notice {
  id: string;
  texts: NoticeTexts;
}

/** In the reader's language, or in one that was written. */
export const noticeText = ({ texts }: Pick<Notice, 'texts'>, locale: Locale): string =>
  texts[locale] ?? LOCALES.map((other) => texts[other]).find(Boolean) ?? '';
