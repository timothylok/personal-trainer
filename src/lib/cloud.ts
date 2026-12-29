// Everything that touches Firebase. Loaded on demand, only when a project is configured.
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut,
} from 'firebase/auth';
import { connectFirestoreEmulator, doc, FieldPath, getFirestore, onSnapshot, runTransaction } from 'firebase/firestore';
import { newerThan, wasDeleted, type CloudDoc } from './sync';

const env = import.meta.env;
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
// No offline cache: localStorage already keeps everything, and uploads compare with the server first.
const db = getFirestore(app);

if (env.VITE_FIREBASE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export interface Account {
  uid: string;
  email: string;
}

export const watchAccount = (cb: (a: Account | null) => void) =>
  onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, email: u.email ?? u.displayName ?? u.uid }));

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });
export const signIn = () => signInWithPopup(auth, google);
export const signOut = () => firebaseSignOut(auth);

const userDoc = (uid: string) => doc(db, 'users', uid);

export function watchDoc(uid: string, cb: (data: CloudDoc | undefined, online: boolean) => void, fail: () => void) {
  return onSnapshot(
    userDoc(uid),
    { includeMetadataChanges: true },
    (snap) => {
      // "No document" while offline says nothing about the server.
      if (!snap.exists() && snap.metadata.fromCache) return;
      cb(snap.data() as CloudDoc | undefined, !snap.metadata.fromCache);
    },
    fail,
  );
}

/** Erases the history and settings. A dated marker stays behind so other devices stop instead of uploading again. */
export function deleteData(uid: string) {
  return runTransaction(db, async (tx) => {
    const old = (await tx.get(userDoc(uid))).data() as CloudDoc | undefined;
    tx.set(userDoc(uid), { deletedAt: Math.max(Date.now(), (old?.deletedAt ?? 0) + 1) });
  });
}

/** Sends what is newer than the server's current copy, one record at a time. Fails when offline. */
export function saveDoc(uid: string, mine: CloudDoc, seenDeletion?: number) {
  return runTransaction(db, async (tx) => {
    const current = (await tx.get(userDoc(uid))).data() as CloudDoc | undefined;
    const data = !wasDeleted(current, seenDeletion) && newerThan(current, mine);
    if (!data) return;
    const fields = [
      ...Object.keys(data.history ?? {}).map((k) => new FieldPath('history', k)),
      ...Object.keys(data.settings ?? {}).map((k) => new FieldPath('settings', k)),
    ];
    // Tells the rules that the user signed in again after deleting, so writing is allowed once more.
    const resumed = current?.deletedAt;
    if (resumed !== undefined) fields.push(new FieldPath('resumed'));
    tx.set(userDoc(uid), resumed === undefined ? data : { ...data, resumed }, { mergeFields: fields });
  });
}
