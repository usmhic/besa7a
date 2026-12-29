import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { useLanguage } from '../state/language';
import { goTo, pathOf, SECTIONS, type Section } from '../state/route';
import { useApi, useLoad, useSession } from '../state/session';
import { Icon } from '../ui/icon';
import { LanguageSelect } from './language-select';
import { Logo } from './logo';

/** The sections are a sidebar on wide screens and a bar at the bottom on phones, like in the app. */
export function Shell({ section, children }: { section: Section; children: ReactNode }) {
  const { t, app } = useLanguage();
  const { leave } = useSession();
  const call = useApi();
  const me = useLoad((api) => api.me());

  useEffect(() => {
    document.title = `${t.sections[section]} · Besa7a`;
    scrollTo(0, 0);
  }, [section, t]);

  function open(event: MouseEvent, next: Section) {
    // A new tab or window is the browser's work.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    goTo(next);
  }
  async function signOut() {
    await call((api) => api.signOut()).catch(() => undefined);
    leave();
  }

  return (
    <div className="shell">
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <header>
        <Logo onDark />
        <span className="tag">{t.admin}</span>
        <div className="account">
          <bdi className="who">{me.data?.email}</bdi>
          <LanguageSelect />
          <button type="button" className="bare" onClick={signOut}>
            <Icon name="leave" />
            <span>{app.me.signOut}</span>
          </button>
        </div>
      </header>
      <nav aria-label={t.menu}>
        {SECTIONS.map((name) => (
          <a
            key={name}
            href={pathOf(name)}
            aria-current={name === section ? 'page' : undefined}
            onClick={(event) => open(event, name)}
          >
            <Icon name={name} />
            <span>{t.sections[name]}</span>
          </a>
        ))}
      </nav>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export const PageTitle = ({
  title,
  about,
  children,
}: {
  title: string;
  about?: string;
  children?: ReactNode;
}) => (
  <div className="page-title">
    <div>
      <h1>{title}</h1>
      {about ? <p className="quiet">{about}</p> : null}
    </div>
    {children}
  </div>
);
