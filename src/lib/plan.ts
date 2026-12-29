import { EXTRA_SQUAT, MOVES, WALK, type Drill, type Move } from '../data/exercises';
import type { Phase, WarmupDrill } from '../data/warmup';
import { stretchesAfter } from './stretch';
import { warmupFor } from './warmup';

export type Level = 'starter' | 'build' | 'full';
export type Effort = 'easy' | 'ok' | 'hard';
export type DayType = 'circuit' | 'cardio' | 'mobility' | 'rest';

export const LEVELS: Record<Level, { moveIds: number[]; rounds: number }> = {
  starter: { moveIds: [1, 2, 4, 5, 6, 8, 9, 15, 17], rounds: 1 },
  build: { moveIds: MOVES.map((m) => m.id), rounds: 1 },
  full: { moveIds: MOVES.map((m) => m.id), rounds: 2 },
};

export const ROUND_REST_SECONDS = 120;

export type Step =
  | { kind: 'warmup'; phase: Phase; drill: WarmupDrill }
  | { kind: 'cooldown'; drill: Drill }
  | { kind: 'move'; move: Move; round: number; dose: string; position: number; count: number }
  | { kind: 'rest'; seconds: number; nextRound: number };

export function movesFor(level: Level, squat = false): Move[] {
  const moves = LEVELS[level].moveIds.map((id) => MOVES.find((m) => m.id === id)!);
  return squat ? [EXTRA_SQUAT, ...moves] : moves;
}

/** The level to drop to on a tired day; the starter level has nothing below it. */
export const lowerLevel = (level: Level): Level | null => ({ starter: null, build: 'starter', full: 'build' } as const)[level];

/** A 1-minute walk, then stretches matched to the moves; 30 seconds per hold or side. */
export function cooldownFor(moves: Move[]): Drill[] {
  return [
    WALK,
    ...stretchesAfter(moves.map((m) => m.id)).map((s) => ({
      name: s.name,
      how: s.how,
      en: s.en,
      seconds: s.perSide ? 60 : 30,
      stretch: { frame: s.frames[0], areas: s.areas, perSide: s.perSide },
    })),
  ];
}

export function buildSteps(level: Level, squat = false, roller = false): Step[] {
  const { rounds } = LEVELS[level];
  const moves = movesFor(level, squat);
  const steps: Step[] = warmupFor(moves.map((m) => m.id), roller).map((w) => ({ kind: 'warmup', ...w }));
  for (let round = 1; round <= rounds; round++) {
    moves.forEach((move, i) => {
      steps.push({
        kind: 'move',
        move,
        round,
        dose: level === 'starter' ? move.starterDose : move.dose,
        position: i + 1,
        count: moves.length,
      });
    });
    // The routine rests between rounds; after the last one the cool-down takes over.
    if (round < rounds) steps.push({ kind: 'rest', seconds: ROUND_REST_SECONDS, nextRound: round + 1 });
  }
  return steps.concat(cooldownFor(moves).map((drill) => ({ kind: 'cooldown', drill })));
}

export function estimateMinutes(level: Level, squat = false, roller = false): number {
  const seconds = buildSteps(level, squat, roller).reduce((sum, s) => {
    if (s.kind === 'rest') return sum + s.seconds;
    if (s.kind === 'move') return sum + (s.move.perSide ? 75 : 50);
    return sum + s.drill.seconds;
  }, 0);
  return Math.round(seconds / 60);
}

export type DayKey = DayType | 'outdoor';

export interface DayPlan {
  /** What gets recorded. */
  type: DayType;
  /** Which text to show. */
  key: DayKey;
}

const day = (type: DayType, key: DayKey = type): DayPlan => ({ type, key });

/** Indexed by Date#getDay(): Sunday first. */
export const WEEK: DayPlan[] = [
  day('rest'), day('circuit'), day('cardio'), day('circuit'), day('mobility'), day('circuit'), day('cardio', 'outdoor'),
];

export interface Entry {
  date: string;
  type: DayType;
  level?: Level;
  minutes?: number;
  effort?: Effort;
  /** When it was recorded; the newer record wins when devices sync. */
  at?: number;
}

/** Local calendar date; toISOString() would shift days in UTC+ time zones. */
export function dateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Monday-to-Sunday dates of the week containing `today`. */
export function weekDates(today: Date): Date[] {
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * Days trained in a row. Scheduled rest days neither add to nor break the run,
 * and today not being done yet does not break it either.
 */
export function streak(history: Entry[], today: Date): number {
  const done = new Set(history.map((e) => e.date));
  let count = 0;
  for (let i = 0; i < 3650; i++) {
    const day = addDays(today, -i);
    if (done.has(dateKey(day))) count++;
    else if (i > 0 && WEEK[day.getDay()].type !== 'rest') break;
  }
  return count;
}

/** Trainer's advice from the most recent circuit efforts at the current level. */
export function advice(history: Entry[], level: Level): { key: 'hardStarter' | 'stepDown' | 'heavier' | 'stepUp'; next?: Level } | null {
  const recent = history.filter((e) => e.type === 'circuit' && e.level === level && e.effort).slice(-2);
  const last = recent.at(-1);
  if (!last) return null;
  if (last.effort === 'hard') {
    if (level === 'starter') return { key: 'hardStarter' };
    return { key: 'stepDown', next: level === 'full' ? 'build' : 'starter' };
  }
  if (recent.length === 2 && recent.every((e) => e.effort === 'easy')) {
    if (level === 'full') return { key: 'heavier' };
    return { key: 'stepUp', next: level === 'starter' ? 'build' : 'full' };
  }
  return null;
}
