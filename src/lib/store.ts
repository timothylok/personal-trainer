import { useCallback, useState } from 'react';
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

export interface State {
  lang: Lang;
  squat: boolean;
  roller: boolean;
  level: Level;
  safetyAccepted: boolean;
  history: Entry[];
  active: Active | null;
}

const KEY = 'daily-routine:v1';
export const INITIAL: State = { lang: detectLang(), squat: false, roller: false, level: 'starter', safetyAccepted: false, history: [], active: null };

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
  return { date: a.date, type: 'circuit', level: a.level, minutes: Math.max(1, Math.round(a.activeMs / 60000)), effort };
}

/** Drops a session left alone for hours, but keeps the workout if only the effort question was missing. */
export function expire(s: State, now = Date.now()): State {
  const a = s.active;
  if (!a || now - a.lastAt < EXPIRES_MS) return s;
  const finished = a.index >= stepsOf(a).length;
  return { ...s, active: null, history: finished ? record(s.history, toEntry(a)) : s.history };
}

/** Accepts whatever is in storage and keeps only the parts that are well formed. */
export function parseState(raw: string | null, now = Date.now()): State {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return INITIAL;
    const history: Entry[] = Array.isArray(v.history)
      ? v.history.filter(
          (e: Entry) =>
            e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && ['circuit', 'cardio', 'mobility', 'rest'].includes(e.type) &&
            (e.effort === undefined || EFFORTS.includes(e.effort)),
        )
      : [];
    const saved = v.active;
    const a = saved && isLevel(saved.level) && Number.isInteger(saved.index) ? migrate(saved) : null;
    const active: Active | null =
      a && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && a.index >= 0 && a.index <= stepsOf(a).length && Number.isFinite(a.lastAt) && Number.isFinite(a.activeMs)
        ? a
        : null;
    const lang: Lang = v.lang === 'zh' || v.lang === 'en' ? v.lang : INITIAL.lang;
    return expire(
      { lang, squat: v.squat === true, roller: v.roller === true, level: isLevel(v.level) ? v.level : 'starter', safetyAccepted: v.safetyAccepted === true, history, active },
      now,
    );
  } catch {
    return INITIAL;
  }
}

/** One entry per day and type: redoing a day replaces the earlier record. */
export function record(history: Entry[], entry: Entry): Entry[] {
  return history.filter((e) => !(e.date === entry.date && e.type === entry.type)).concat(entry);
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function useStore() {
  const [state, setState] = useState<State>(() => parseState(read()));
  const [saveFailed, setSaveFailed] = useState(false);
  const update = useCallback((fn: (s: State) => State) => {
    setState((s) => {
      const next = fn(s);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        setSaveFailed(true);
      }
      return next;
    });
  }, []);
  return { state, update, saveFailed };
}
