import type { LogEntry } from '@besa7a/core/admin';
import { useState } from 'react';
import { Waiting } from '../parts/error-text';
import { PageTitle } from '../parts/shell';
import { moment } from '../format';
import { useLanguage } from '../state/language';
import { useApi, useLoad } from '../state/session';

export function Activity() {
  const { t, locale } = useLanguage();
  const words = t.activity;
  const call = useApi();
  const loaded = useLoad((api) => api.log());
  const [older, setOlder] = useState<{ rows: LogEntry[]; more: boolean } | null>(null);
  const rows = [...(loaded.data?.rows ?? []), ...(older?.rows ?? [])];
  const more = (older ?? loaded.data)?.more;

  async function showMore() {
    const next = await call((api) => api.log(rows.at(-1)!.id));
    setOlder({ rows: [...(older?.rows ?? []), ...next.rows], more: next.more });
  }

  return (
    <>
      <PageTitle title={t.sections.activity} about={words.about} />
      <Waiting of={loaded} />
      {loaded.data && rows.length === 0 ? <p className="empty">{words.none}</p> : null}
      {rows.length > 0 ? (
        <ul className="card log">
          {rows.map((entry) => (
            <li key={entry.id}>
              <span>
                <Sentence entry={entry} />
              </span>
              <span className="quiet">
                <bdi>{entry.admin}</bdi> ·{' '}
                <time dateTime={entry.at}>{moment(entry.at, locale)}</time>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {more ? (
        <button type="button" className="plain" onClick={showMore}>
          {words.more}
        </button>
      ) : null}
    </>
  );
}

/** An email or a message inside a sentence may run the other way. */
function Sentence({ entry: { action, detail } }: { entry: LogEntry }) {
  const { t, app } = useLanguage();
  const [before, after] = t.activity.actions[action].split('{detail}');
  const name = app.dishes[detail as keyof typeof app.dishes] ?? detail;
  return (
    <>
      {before}
      {detail === null ? null : <bdi>{name}</bdi>}
      {after}
    </>
  );
}
