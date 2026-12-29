// How this device and the cloud copy are combined. No Firebase code here.
import type { Entry } from './plan';
import { INITIAL, isEntry, isSetting, SETTINGS, type SettingKey, type State } from './store';

export type CloudSettings = Partial<Record<SettingKey, { value: State[SettingKey]; at: number }>>;

/** One document per account. History is keyed by day and type, so devices update single records. */
export interface CloudDoc {
  history?: Record<string, Entry>;
  settings?: CloudSettings;
  /** Set when the owner deleted their data; devices that synced before must not upload it again. */
  deletedAt?: number;
}

export const entryKey = (e: Entry) => `${e.date}_${e.type}`;

/** Firestore refuses `undefined` values. */
const clean = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const validSetting = (cloud: CloudDoc | undefined, k: SettingKey) => {
  const s = cloud?.settings?.[k];
  return s && isSetting(k, s.value) && Number.isFinite(s.at) ? s : undefined;
};
const cloudEntries = (cloud: CloudDoc | undefined) =>
  new Map(Object.values(cloud?.history ?? {}).filter(isEntry).map((e) => [entryKey(e), e]));

/** The part of `mine` that is newer than the cloud copy, or null. On a tie the cloud wins, so devices always settle. */
export function newerThan(cloud: CloudDoc | undefined, mine: CloudDoc): CloudDoc | null {
  const theirs = cloudEntries(cloud);
  const history = Object.entries(mine.history ?? {}).filter(([k, e]) => {
    const other = theirs.get(k);
    return !other || (e.at ?? 0) > (other.at ?? 0);
  });
  const settings = SETTINGS.filter((k) => {
    const s = mine.settings?.[k];
    return s && s.at > (validSetting(cloud, k)?.at ?? 0);
  }).map((k) => [k, mine.settings![k]]);
  if (!history.length && !settings.length) return null;
  return {
    ...(history.length && { history: Object.fromEntries(history) }),
    ...(settings.length && { settings: Object.fromEntries(settings) as CloudSettings }),
  };
}

/** True if the data was deleted after this device last heard of a deletion. */
export const wasDeleted = (cloud: CloudDoc | undefined, seen = 0) => (cloud?.deletedAt ?? 0) > seen;

/** Settings never changed by the user have time 0 and are not sent. */
const toCloud = (s: State): CloudDoc => ({
  history: Object.fromEntries(s.history.map((e) => [entryKey(e), clean(e)])),
  settings: Object.fromEntries(SETTINGS.map((k) => [k, { value: s[k], at: s.settingsAt[k] ?? 0 }])),
});

/** What this device should hold, and what it still needs to send. Returns the same `state` object if nothing changes. */
export function reconcile(local: State, cloud: CloudDoc | undefined): { state: State; upload: CloudDoc | null } {
  const upload = newerThan(cloud, toCloud(local));
  const merged = cloudEntries(cloud);
  for (const e of Object.values(upload?.history ?? {})) merged.set(entryKey(e), e);

  let state = local;
  const incoming = [...merged].some(([k, e]) => {
    const mine = local.history.find((h) => entryKey(h) === k);
    return !mine || (mine.at ?? 0) !== (e.at ?? 0) || mine.level !== e.level || mine.minutes !== e.minutes || mine.effort !== e.effort;
  });
  if (incoming) state = { ...state, history: [...merged.values()].sort((a, b) => a.date.localeCompare(b.date)) };

  for (const k of SETTINGS) {
    const theirs = validSetting(cloud, k);
    const at = local.settingsAt[k] ?? 0;
    if (theirs && theirs.at >= at && (theirs.at !== at || theirs.value !== local[k]))
      state = { ...state, [k]: theirs.value, settingsAt: { ...state.settingsAt, [k]: theirs.at } };
  }
  return { state, upload };
}

/**
 * Makes `uid` the owner of what this device holds. The first account adopts existing history.
 * After that, each account's data is set aside when another signs in, and restored on return.
 */
export function switchAccount(s: State, uid: string, load: (uid: string) => State | null, save: (uid: string, s: State) => void): State {
  if (s.syncUid === uid) return s;
  if (!s.syncUid) return { ...s, syncUid: uid };
  save(s.syncUid, s);
  const { lang, safetyAccepted } = s;
  return { ...(load(uid) ?? { ...INITIAL, lang }), safetyAccepted, syncUid: uid };
}
