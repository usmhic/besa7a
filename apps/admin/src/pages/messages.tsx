import { fill, isRtl, LOCALE_NAMES, LOCALES, noticeText } from '@besa7a/core';
import { NOTICE_LENGTH, type AdminNotice, type NoticeInput } from '@besa7a/core/admin';
import { useState } from 'react';
import { Waiting } from '../parts/error-text';
import { PageTitle } from '../parts/shell';
import { fullDay } from '../format';
import { useLanguage } from '../state/language';
import { useApi, useLoad } from '../state/session';
import { Dialog } from '../ui/dialog';
import { Icon } from '../ui/icon';

type Open = { kind: 'write'; notice: AdminNotice | null } | { kind: 'delete'; notice: AdminNotice };

export function Messages() {
  const { t, app, locale } = useLanguage();
  const words = t.messages;
  const call = useApi();
  const loaded = useLoad((api) => api.notices());
  const [open, setOpen] = useState<Open | null>(null);
  const dialog = { onDone: loaded.reload, onClose: () => setOpen(null) };
  const state = (notice: AdminNotice) => {
    if (notice.shown) return <span className="tag good">{words.shown}</span>;
    const ended = notice.until !== null && notice.until < new Date().toISOString().slice(0, 10);
    return <span className="tag">{ended ? words.ended : words.behind}</span>;
  };

  return (
    <>
      <PageTitle title={t.sections.messages} about={words.about}>
        <button type="button" onClick={() => setOpen({ kind: 'write', notice: null })}>
          <Icon name="plus" />
          {words.new}
        </button>
      </PageTitle>
      <Waiting of={loaded} />
      {loaded.data?.length === 0 ? <p className="empty">{words.none}</p> : null}
      <ul className="stack">
        {loaded.data?.map((notice) => (
          <li key={notice.id} className="card">
            <div className="line">
              {state(notice)}
              <span className="quiet">
                {notice.until
                  ? fill(words.until, { date: fullDay(notice.until, locale) })
                  : words.always}
              </span>
            </div>
            <p dir="auto">{noticeText(notice, locale)}</p>
            <div className="line">
              <span className="quiet">
                {LOCALES.filter((one) => notice.texts[one])
                  .map((one) => LOCALE_NAMES[one])
                  .join(' · ')}
              </span>
              <span className="actions">
                <button
                  type="button"
                  className="small"
                  onClick={() => setOpen({ kind: 'write', notice })}
                >
                  {words.edit}
                </button>
                <button
                  type="button"
                  className="small risky"
                  onClick={() => setOpen({ kind: 'delete', notice })}
                >
                  {words.delete}
                </button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      {open?.kind === 'write' ? (
        <Write key={open.notice?.id ?? 'new'} notice={open.notice} {...dialog} />
      ) : null}
      {open?.kind === 'delete' ? (
        <Dialog
          title={words.delete}
          action={app.me.deleteConfirm}
          danger
          submit={() => call((api) => api.deleteNotice(open.notice.id))}
          {...dialog}
        >
          <p dir="auto">{noticeText(open.notice, locale)}</p>
        </Dialog>
      ) : null}
    </>
  );
}

function Write({
  notice,
  ...dialog
}: {
  notice: AdminNotice | null;
  onDone: () => void;
  onClose: () => void;
}) {
  const { t, app } = useLanguage();
  const words = t.messages;
  const call = useApi();
  const [draft, setDraft] = useState<NoticeInput>({
    texts: notice?.texts ?? {},
    until: notice?.until ?? null,
  });
  return (
    <Dialog
      title={notice ? words.edit : words.new}
      action={notice ? app.common.save : words.publish}
      submit={() =>
        call((api) => (notice ? api.changeNotice(notice.id, draft) : api.addNotice(draft)))
      }
      {...dialog}
    >
      <p className="quiet">{words.languages}</p>
      {LOCALES.map((one) => (
        <label key={one}>
          {LOCALE_NAMES[one]}
          <textarea
            lang={one}
            dir={isRtl(one) ? 'rtl' : 'ltr'}
            rows={2}
            maxLength={NOTICE_LENGTH}
            value={draft.texts[one] ?? ''}
            onChange={(event) =>
              setDraft({ ...draft, texts: { ...draft.texts, [one]: event.target.value } })
            }
          />
        </label>
      ))}
      <label>
        {words.lastDay}
        <input
          type="date"
          value={draft.until ?? ''}
          onChange={(event) => setDraft({ ...draft, until: event.target.value || null })}
        />
        <span className="quiet">{words.lastDayAbout}</span>
      </label>
    </Dialog>
  );
}
