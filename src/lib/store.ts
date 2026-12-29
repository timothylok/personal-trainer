import { useCallback, useEffect, useState } from 'react';
import { detectLang, type Lang } from '../i18n';
import { buildSteps, dateKey, LEVELS, type Effort, type Entry, type Level } from './plan';

export interface Active {
  date: string;
  level: Level;
  /** Whether this session includes the optional squat; step positions depend on it. */
  squat?: boolean;
  /** Whether the warm-up includes foam rolling. Missing on sessions saved before the three-phase warm-up. */
  roller?: boolean;
  index: number;
  /** Last tap, used to expire an abandoned session. */
  lastAt: number;
  /** Time actually spent training; long pauses are not counted. */
  activeMs: number;
  /** Clock time the current rest ends, so a reload does not restart it. */
  restEndsAt?: number;
}

export const SETTINGS = ['level', 'squat', 'roller', 'lang'] as const;
export type SettingKey = (typeof SETTINGS)[number];

export interface State {
  lang: Lang;
  squat: boolean;
  roller: boolean;
  level: Level;
  safetyAccepted: boolean;
  history: Entry[];
  active: Active | null;
  /** When the user last changed each setting; missing if never. Used by sync. */
  settingsAt: Partial<Record<SettingKey, number>>;
  /** Account this history belongs to, so it is never merged into another one. */
  syncUid?: string;
  /** The latest cloud deletion this device knows about. Older knowledge must not upload over a newer one. */
  seenDeletion?: number;
}

const KEY = 'daily-routine:v1';
export const INITIAL: State = { lang: detectLang(), squat: false, roller: false, level: 'starter', safetyAccepted: false, history: [], active: null, settingsAt: {} };

const isLevel = (v: unknown): v is Level => typeof v === 'string' && Object.hasOwn(LEVELS, v);
const EFFORTS: Effort[] = ['easy', 'ok', 'hard'];

const EXPIRES_MS = 6 * 60 * 60 * 1000;
const MAX_GAP_MS = 5 * 60 * 1000;

const stepsOf = (a: Active) => buildSteps(a.level, a.squat === true, a.roller === true);

const OLD_WARMUP_STEPS = 5;

/** Sessions saved with the old five-step warm-up keep their place: same move, or the start if still warming up. */
function migrate(a: Active): Active {
  if (typeof a.roller === 'boolean') return a;
  const warmup = buildSteps(a.level, a.squat === true).filter((s) => s.kind === 'warmup').length;
  return { ...a, roller: false, index: a.index < OLD_WARMUP_STEPS ? 0 : a.index - OLD_WARMUP_STEPS + warmup };
}

export function startSession(level: Level, now = Date.now(), squat = false, roller = false): Active {
  return { date: dateKey(new Date(now)), level, squat, roller, index: 0, lastAt: now, activeMs: 0 };
}

export function moveTo(a: Active, index: number, now = Date.now()): Active {
  const step = stepsOf(a)[index];
  return {
    ...a,
    index,
    lastAt: now,
    activeMs: a.activeMs + Math.min(MAX_GAP_MS, Math.max(0, now - a.lastAt)),
    restEndsAt: step?.kind === 'rest' ? now + step.seconds * 1000 : undefined,
  };
}

/** The record belongs to the day the session began, even past midnight. */
export function toEntry(a: Active, effort?: Effort): Entry {
  return { date: a.date, type: 'circuit', level: a.level, minutes: Math.max(1, Math.round(a.activeMs / 60000)), effort, at: a.lastAt };
}

/** Drops a session left alone for hours, but keeps the workout if only the effort question was missing. */
export function expire(s: State, now = Date.now()): State {
  const a = s.active;
  if (!a || now - a.lastAt < EXPIRES_MS) return s;
  const entry = toEntry(a);
  // A later record, such as one synced from another device, is kept.
  const newer = s.history.some((e) => e.date === entry.date && e.type === entry.type && (e.at ?? 0) >= a.lastAt);
  const finished = a.index >= stepsOf(a).length && !newer;
  return { ...s, active: null, history: finished ? record(s.history, entry) : s.history };
}

const optionalCount = (v: unknown, max: number) => v === undefined || (typeof v === 'number' && v >= 0 && v <= max);

/** Records come from storage and the cloud. One bad field must not be able to break the app. */
export const isEntry = (e: unknown): e is Entry => {
  const v = e as Entry | null;
  return (
    !!v && typeof v.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.date) &&
    ['circuit', 'cardio', 'mobility', 'rest'].includes(v.type) &&
    (v.level === undefined || isLevel(v.level)) &&
    (v.effort === undefined || EFFORTS.includes(v.effort)) &&
    optionalCount(v.minutes, 24 * 60) && optionalCount(v.at, Number.MAX_SAFE_INTEGER)
  );
};

export const isSetting = (k: SettingKey, v: unknown): boolean =>
  k === 'level' ? isLevel(v) : k === 'lang' ? v === 'zh' || v === 'en' : typeof v === 'boolean';

/** Accepts whatever is in storage and keeps only the parts that are well formed. */
export function parseState(raw: string | null, now = Date.now()): State {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return INITIAL;
    const history: Entry[] = Array.isArray(v.history) ? v.history.filter(isEntry) : [];
    const saved = v.active;
    const a = saved && isLevel(saved.level) && Number.isInteger(saved.index) ? migrate(saved) : null;
    const active: Active | null =
      a && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && a.index >= 0 && a.index <= stepsOf(a).length && Number.isFinite(a.lastAt) && Number.isFinite(a.activeMs)
        ? a
        : null;
    const lang: Lang = v.lang === 'zh' || v.lang === 'en' ? v.lang : INITIAL.lang;
    const settings = { lang, squat: v.squat === true, roller: v.roller === true, level: isLevel(v.level) ? v.level : INITIAL.level };
    // Choices saved before sync existed have no times; mark them as chosen so another device's defaults cannot win.
    const settingsAt = Object.fromEntries(
      v.settingsAt && typeof v.settingsAt === 'object'
        ? SETTINGS.map((k) => [k, v.settingsAt[k]]).filter(([, at]) => Number.isFinite(at))
        : SETTINGS.filter((k) => settings[k] !== INITIAL[k]).map((k) => [k, 1]),
    );
    const syncUid = typeof v.syncUid === 'string' ? v.syncUid : undefined;
    const seenDeletion = Number.isFinite(v.seenDeletion) ? v.seenDeletion : undefined;
    return expire({ ...settings, seenDeletion, safetyAccepted: v.safetyAccepted === true, history, active, settingsAt, syncUid }, now);
  } catch {
    return INITIAL;
  }
}

/** Notes when the user changes a setting. Always later than before, even if another device's clock runs fast. */
export function stamp(prev: State, next: State, now = Date.now()): State {
  const changed = SETTINGS.filter((k) => next[k] !== prev[k]);
  if (!changed.length) return next;
  return { ...next, settingsAt: { ...next.settingsAt, ...Object.fromEntries(changed.map((k) => [k, Math.max(now, (prev.settingsAt[k] ?? 0) + 1)])) } };
}

/** One entry per day and type: redoing a day replaces the earlier record. */
export function record(history: Entry[], entry: Entry): Entry[] {
  const old = history.find((e) => e.date === entry.date && e.type === entry.type);
  const at = Math.max(entry.at ?? Date.now(), (old?.at ?? 0) + 1);
  return history.filter((e) => e !== old).concat({ ...entry, at });
}

function read(key = KEY): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const accountKey = (uid: string) => `${KEY}:${uid}`;
export const loadAccount = (uid: string): State | null => {
  const raw = read(accountKey(uid));
  return raw === null ? null : parseState(raw);
};
/** Throws if storage is full, so the caller can keep what it has. */
export const saveAccount = (uid: string, s: State) => localStorage.setItem(accountKey(uid), JSON.stringify(s));

export function useStore() {
  const [state, setState] = useState<State>(() => parseState(read()));
  const [saveFailed, setSaveFailed] = useState(false);

  // Follow changes made in other tabs, so this one never saves an old copy over them.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setState(parseState(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const write = useCallback((fn: (s: State) => State) => {
    setState((s) => {
      try {
        const next = fn(s);
        if (next !== s) localStorage.setItem(KEY, JSON.stringify(next));
        return next;
      } catch {
        setSaveFailed(true);
        return s;
      }
    });
  }, []);
  const update = useCallback((fn: (s: State) => State) => {
    setState((s) => {
      const next = stamp(s, fn(s));
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        setSaveFailed(true);
      }
      return next;
    });
  }, []);
  /** `write` is for sync: it adds no change times, and changes nothing if saving fails. */
  return { state, update, write, saveFailed };
}
