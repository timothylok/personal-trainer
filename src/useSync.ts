import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Account } from './lib/cloud';
import { loadAccount, saveAccount, type State } from './lib/store';
import { reconcile, switchAccount, wasDeleted, type CloudDoc } from './lib/sync';

type Cloud = typeof import('./lib/cloud');

/** Sync is offered only in builds that have a Firebase project configured. */
const configured = !!import.meta.env.VITE_FIREBASE_PROJECT_ID;
const RETRY_MS = 5000;

export type SyncStatus = 'loading' | 'signedOut' | 'connecting' | 'synced' | 'waiting' | 'failed';
export type SyncError = 'popupBlocked' | 'domain' | 'signInFailed' | 'deleteFailed' | null;

export interface Sync {
  status: SyncStatus;
  email?: string;
  error: SyncError;
  signIn: () => void;
  signOut: () => void;
  retry: () => void;
  /** Erases the cloud copy and signs out everywhere; each device keeps its own history. */
  deleteData: () => void;
  deleting: boolean;
  deleted: boolean;
}

/** Loads Firebase at start, because Safari only allows the sign-in window if it opens straight from the tap. */
export function useSync(state: State, write: (fn: (s: State) => State) => void): Sync | null {
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [remote, setRemote] = useState<{ uid: string; data?: CloudDoc; online: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<SyncError>(null);
  const [attempt, setAttempt] = useState(0);
  const [tick, setTick] = useState(0);
  const sending = useRef(false);
  /** Something changed while a save was running. */
  const missed = useRef(false);
  /** Set by tapping sign in, which is consent to start over after an earlier deletion. */
  const fresh = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let stop: (() => void) | undefined;
    let gone = false;
    setFailed(false);
    import('./lib/cloud').then(
      (c) => {
        if (gone) return;
        setCloud(c);
        stop = c.watchAccount(setAccount);
      },
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, [attempt]);

  // From here on the device's history belongs to this account, even before the server answers.
  const uid = account?.uid;
  useEffect(() => {
    if (uid) write((s) => switchAccount(s, uid, loadAccount, saveAccount));
  }, [uid, write]);

  useEffect(() => {
    setRemote(null);
    if (!cloud || !uid) return;
    return cloud.watchDoc(uid, (data, online) => setRemote({ uid, data, online }), () => setFailed(true));
  }, [cloud, uid, attempt]);

  const gone = remote !== null && wasDeleted(remote.data, state.seenDeletion);
  const ready = remote !== null && remote.uid === uid && state.syncUid === uid && !gone;
  const result = useMemo(() => (ready ? reconcile(state, remote.data) : null), [ready, state, remote]);

  // Deleted here or on another device: sign out and keep what this device has.
  const finishDeletion = useCallback(() => {
    setDeleting(false);
    setFailed(false);
    setDeleted(true);
    void cloud?.signOut();
  }, [cloud]);
  useEffect(() => {
    if (!remote || remote.uid !== uid || state.syncUid !== uid) return;
    if (gone && fresh.current) write((s) => (s.syncUid === uid ? { ...s, seenDeletion: remote.data!.deletedAt } : s));
    else if (gone) finishDeletion();
    if (remote.online) fresh.current = false;
  }, [uid, remote, gone, state.syncUid, write, finishDeletion]);

  useEffect(() => {
    if (!cloud || !uid || !result || failed) return;
    if (result.state !== state) {
      write((s) => (s.syncUid === uid ? reconcile(s, remote!.data).state : s));
      return;
    }
    if (!result.upload || !remote!.online) return;
    if (sending.current) {
      missed.current = true;
      return;
    }
    sending.current = true;
    missed.current = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    cloud.saveDoc(uid, result.upload, state.seenDeletion).then(
      () => {
        sending.current = false;
        if (missed.current) setTick((n) => n + 1);
      },
      (e: { code?: string }) => {
        sending.current = false;
        if (e.code === 'permission-denied') setFailed(true);
        else retry = setTimeout(() => setTick((n) => n + 1), RETRY_MS);
      },
    );
    return () => clearTimeout(retry);
  }, [cloud, uid, result, state, remote, failed, tick, write]);

  const signIn = useCallback(() => {
    setError(null);
    setDeleted(false);
    fresh.current = true;
    cloud?.signIn().catch((e: { code?: string }) => {
      fresh.current = false;
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(e.code ?? '')) return;
      setError(e.code === 'auth/popup-blocked' ? 'popupBlocked' : e.code === 'auth/unauthorized-domain' ? 'domain' : 'signInFailed');
    });
  }, [cloud]);

  const deleteData = () => {
    if (!cloud || !uid || deleting) return;
    setDeleting(true);
    setError(null);
    cloud.deleteData(uid).then(finishDeletion, () => {
      setDeleting(false);
      setError('deleteFailed');
    });
  };

  if (!configured) return null;
  const status: SyncStatus =
    failed ? 'failed'
    : account === undefined ? 'loading'
    : !account ? 'signedOut'
    : !ready ? (navigator.onLine ? 'connecting' : 'waiting')
    : result?.upload || !remote.online ? 'waiting'
    : 'synced';
  return {
    status,
    email: account?.email,
    error,
    signIn,
    signOut: () => void cloud?.signOut(),
    retry: () => {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
    deleteData,
    deleting,
    deleted,
  };
}
