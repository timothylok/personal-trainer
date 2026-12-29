import { useState } from 'react';
import { useI18n } from './i18n';
import type { Sync } from './useSync';

/** Top-of-screen shortcut: one tap to sign in, then the sync state. */
export function AccountPill({ sync }: { sync: Sync }) {
  const { t } = useI18n();
  const s = t.sync;
  if (sync.status === 'loading') return null;
  return sync.status === 'signedOut' ? (
    <button type="button" onClick={sync.signIn}>{s.signIn}</button>
  ) : (
    <a href="#/week" className={sync.status === 'failed' ? 'failed' : undefined}>{s.short[sync.status]}</a>
  );
}

export function Account({ sync }: { sync: Sync }) {
  const { t } = useI18n();
  const s = t.sync;
  const [confirming, setConfirming] = useState(false);
  const canDelete = sync.status === 'synced' || sync.status === 'waiting' || sync.status === 'failed';
  return (
    <section className="account">
      <h2>{s.title}</h2>
      {sync.status === 'loading' ? (
        <p role="status">{s.connecting}</p>
      ) : sync.status === 'signedOut' ? (
        <>
          {sync.deleted && <p role="status">{s.deleted}</p>}
          <p>{s.pitch}</p>
          <button type="button" className="secondary" onClick={sync.signIn}>{s.signIn}</button>
          <p className="targets">{s.privacy}</p>
        </>
      ) : (
        <>
          {sync.email && <p>{s.signedInAs(sync.email)}</p>}
          <p role="status">{s[sync.status]}</p>
          {sync.status === 'failed' && (
            <button type="button" className="secondary" onClick={sync.retry}>{s.retry}</button>
          )}
          {sync.email && <button type="button" className="link" disabled={sync.deleting} onClick={sync.signOut}>{s.signOut}</button>}
          {canDelete && !confirming && (
            <button type="button" className="link" onClick={() => setConfirming(true)}>{s.deleteStart}</button>
          )}
          {canDelete && confirming && (
            <div className="confirm">
              <p>{s.deleteWarning}</p>
              <button type="button" className="secondary" disabled={sync.deleting} onClick={sync.deleteData}>
                {sync.deleting ? s.deletingNow : s.deleteConfirm}
              </button>
              <button type="button" className="link" disabled={sync.deleting} onClick={() => setConfirming(false)}>{s.cancel}</button>
            </div>
          )}
        </>
      )}
      {sync.error && <p role="alert">{s[sync.error]}</p>}
    </section>
  );
}
