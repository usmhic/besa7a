import { ApiError } from '../api';
import type { Loaded } from '../state/session';
import { useLanguage } from '../state/language';

export function useErrorText(): (error: unknown) => string {
  const { t, app } = useLanguage();
  const texts: Record<string, string> = {
    ...t.errors,
    network: app.errors.network,
    credentials: app.errors.credentials,
    too_many: app.errors.tooMany,
  };
  return (error) => (error instanceof ApiError && texts[error.code]) || app.errors.unknown;
}

/** Until a page has something to show: that it is on its way, or what went wrong. */
export function Waiting({ of: { data, error, reload } }: { of: Loaded<unknown> }) {
  const { app } = useLanguage();
  const errorText = useErrorText();
  if (error) {
    return (
      <div className="problem" role="alert">
        <p>{errorText(error)}</p>
        <button type="button" className="plain" onClick={reload}>
          {app.common.retry}
        </button>
      </div>
    );
  }
  return data ? null : <p className="quiet">{app.common.loading}</p>;
}
