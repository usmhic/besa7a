import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useErrorText } from '../parts/error-text';
import { useLanguage } from '../state/language';

/** A form over the page. It stays open, with everything in it, when the change fails. */
export function Dialog({
  title,
  action,
  danger = false,
  submit,
  onDone,
  onClose,
  children,
}: {
  title: string;
  action: string;
  danger?: boolean;
  submit: () => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const { app } = useLanguage();
  const errorText = useErrorText();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} aria-labelledby={id} onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await submit();
            onDone();
            dialog.current?.close();
          } catch (problem) {
            setError(problem);
            setBusy(false);
          }
        }}
      >
        <h2 id={id}>{title}</h2>
        {children}
        {error ? (
          <p className="problem" role="alert">
            {errorText(error)}
          </p>
        ) : null}
        <div className="buttons">
          <button type="button" className="plain" onClick={() => dialog.current?.close()}>
            {app.common.cancel}
          </button>
          <button type="submit" className={danger ? 'danger' : ''} disabled={busy}>
            {action}
          </button>
        </div>
      </form>
    </dialog>
  );
}
