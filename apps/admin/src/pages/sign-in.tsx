import { useEffect, useState } from 'react';
import { signIn } from '../api';
import { useErrorText } from '../parts/error-text';
import { LanguageSelect } from '../parts/language-select';
import { Logo } from '../parts/logo';
import { useLanguage } from '../state/language';
import { useSession } from '../state/session';

export function SignIn() {
  const { t, app } = useLanguage();
  const { enter, ended } = useSession();
  const errorText = useErrorText();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    document.title = `${t.signIn.title} · Besa7a`;
  }, [t]);

  return (
    <main className="door">
      <Logo />
      <form
        className="card"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          try {
            enter((await signIn(email, password)).token);
          } catch (problem) {
            setError(problem);
            setBusy(false);
          }
        }}
      >
        <h1>{t.signIn.title}</h1>
        <p className="quiet">{ended && !error ? t.errors.signed_out : t.signIn.about}</p>
        <label>
          {app.me.email}
          <input
            type="email"
            autoComplete="username"
            dir="ltr"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          {app.me.password}
          <input
            type="password"
            autoComplete="current-password"
            dir="ltr"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error ? (
          <p className="problem" role="alert">
            {errorText(error)}
          </p>
        ) : null}
        <button type="submit" disabled={busy}>
          {app.me.signIn}
        </button>
      </form>
      <div className="door-foot">
        <LanguageSelect />
        <a href="/">{t.signIn.toApp}</a>
      </div>
    </main>
  );
}
