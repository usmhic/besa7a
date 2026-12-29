import { noticeText } from '@besa7a/core';
import { useStore } from '@/state/store';
import { Button, Card, Text } from '@/ui';

/** What the people who run Besa7a tell everyone. It goes away for good once someone has read it. */
export function Notice() {
  const { t, locale, me, closedNotice, closeNotice } = useStore();
  const notice = me?.notice;
  if (!notice || notice.id === closedNotice) return null;
  return (
    <Card>
      <Text size="strong">{t.common.notice}</Text>
      <Text>{noticeText(notice, locale)}</Text>
      <Button kind="plain" label={t.common.gotIt} onPress={() => closeNotice(notice.id)} />
    </Card>
  );
}
