import { fill } from '@besa7a/core';
import { PAGE_SIZE, PEOPLE_FILTERS, type PeopleFilter, type Person } from '@besa7a/core/admin';
import { useDeferredValue, useState } from 'react';
import { Waiting } from '../parts/error-text';
import { PageTitle } from '../parts/shell';
import { fullDay, number } from '../format';
import { useLanguage } from '../state/language';
import { useApi, useLoad } from '../state/session';
import { Choice } from '../ui/choice';
import { Dialog } from '../ui/dialog';

type Ask = 'makeAdmin' | 'removeAdmin' | 'signOut' | 'delete';

export function People() {
  const { t, app, locale } = useLanguage();
  const words = t.people;
  const call = useApi();
  const [typed, setTyped] = useState('');
  const search = useDeferredValue(typed.trim().toLowerCase());
  const [show, setShow] = useState<PeopleFilter>('all');
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState<{ ask: Ask; person: Person } | null>(null);
  const me = useLoad((api) => api.me());
  const loaded = useLoad((api) => api.people(search, show, page), `${search} ${show} ${page}`);
  const { data, busy, reload } = loaded;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const run = ({ ask, person }: NonNullable<typeof asking>) =>
    call((api) => {
      if (ask === 'delete') return api.deletePerson(person.id);
      if (ask === 'signOut') return api.signOutPerson(person.id);
      return api.setAdmin(person.id, ask === 'makeAdmin');
    });

  return (
    <>
      <PageTitle title={t.sections.people} about={words.about} />
      <div className="filters">
        <input
          type="search"
          placeholder={words.search}
          aria-label={words.search}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setPage(1);
          }}
        />
        <Choice
          label={words.show}
          options={PEOPLE_FILTERS.map((value) => ({ value, label: words.filters[value] }))}
          value={show}
          onChange={(value) => {
            setShow(value);
            setPage(1);
          }}
        />
      </div>
      <Waiting of={loaded} />
      {data?.rows.length === 0 ? <p className="empty">{words.none}</p> : null}
      {data && data.rows.length > 0 ? (
        <table className="rows card" aria-busy={busy}>
          <caption className="hidden">{t.sections.people}</caption>
          <thead>
            <tr>
              <th scope="col">{app.me.email}</th>
              <th scope="col">{words.joined}</th>
              <th scope="col">{words.lastOpened}</th>
              <td />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((person) => {
              const self = person.email !== null && person.email === me.data?.email;
              const button = (ask: Ask) => (
                <button
                  type="button"
                  className={ask === 'delete' ? 'small risky' : 'small'}
                  onClick={() => setAsking({ ask, person })}
                >
                  {words[ask]}
                </button>
              );
              return (
                <tr key={person.id}>
                  <th scope="row">
                    {person.email ? (
                      <bdi>{person.email}</bdi>
                    ) : (
                      <span className="quiet">{words.noEmail}</span>
                    )}
                    {person.admin ? <span className="tag">{t.admin}</span> : null}
                  </th>
                  <td data-label={words.joined}>{fullDay(person.joined, locale)}</td>
                  <td data-label={words.lastOpened}>
                    {person.lastOpened ? fullDay(person.lastOpened, locale) : '–'}
                  </td>
                  <td className="actions">
                    {self ? (
                      <span className="quiet">{words.you}</span>
                    ) : (
                      <>
                        {person.email ? button(person.admin ? 'removeAdmin' : 'makeAdmin') : null}
                        {person.email && person.lastOpened ? button('signOut') : null}
                        {button('delete')}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}
      {data ? (
        <div className="pager">
          <p role="status">{fill(words.found, { n: number(data.total, locale) })}</p>
          {pages > 1 ? (
            <>
              <button
                type="button"
                className="plain"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                {words.previous}
              </button>
              <span>{fill(words.page, { page, pages })}</span>
              <button
                type="button"
                className="plain"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                {app.common.next}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      {asking ? (
        <Dialog
          title={words[asking.ask]}
          action={asking.ask === 'delete' ? app.me.deleteConfirm : words[asking.ask]}
          danger={asking.ask === 'delete'}
          submit={() => run(asking)}
          onDone={reload}
          onClose={() => setAsking(null)}
        >
          <p>
            <bdi>
              <strong>{asking.person.email ?? words.noEmail}</strong>
            </bdi>
          </p>
          <p>{words.explain[asking.ask]}</p>
        </Dialog>
      ) : null}
    </>
  );
}
