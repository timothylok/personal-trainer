import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { MOVES } from '../data/exercises';
import { blend } from '../Figure';
import { advice, buildSteps, dateKey, streak, weekDates, type Entry } from './plan';
import { INITIAL, expire, moveTo, parseState, record, startSession, toEntry } from './store';

const day = (s: string) => new Date(`${s}T12:00:00`);
const done = (date: string, extra: Partial<Entry> = {}): Entry => ({ date, type: 'circuit', ...extra });

describe('routine', () => {
  it('has the 17 moves in order, each with photos on disk', () => {
    expect(MOVES.map((m) => m.id)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    for (const m of MOVES)
      for (const f of m.frames) expect(existsSync(`public/moves/${f}.jpg`), f).toBe(true);
  });

  it('shows every move with either photos or a drawing', () => {
    for (const m of MOVES) expect(m.frames.length > 0 !== Boolean(m.figure), m.name).toBe(true);
  });

  it('blends drawn poses from first to last', () => {
    const frames: Record<string, [number, number]>[] = [{ a: [0, 0] }, { a: [10, 20] }, { a: [30, 20] }];
    expect([blend(frames, -1).a, blend(frames, 0.25).a, blend(frames, 1).a]).toEqual([[0, 0], [5, 10], [30, 20]]);
  });

  it('says where the band goes for every band move', () => {
    for (const m of MOVES) if (m.gear.includes('彈力帶')) expect(m.setup, m.name).toBeTruthy();
  });

  it('full level is 2 rounds of 17 with one 2-minute rest between', () => {
    const steps = buildSteps('full');
    expect(steps.filter((s) => s.kind === 'move')).toHaveLength(34);
    expect(steps.filter((s) => s.kind === 'rest')).toEqual([{ kind: 'rest', seconds: 120, nextRound: 2 }]);
  });

  it('starter uses reduced doses and no rest', () => {
    const steps = buildSteps('starter');
    expect(steps.some((s) => s.kind === 'rest')).toBe(false);
    const first = steps.find((s) => s.kind === 'move');
    expect(first?.kind === 'move' && first.dose).toBe('8');
  });
});

describe('dates and streak', () => {
  it('uses the local calendar date', () => {
    expect(dateKey(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
  });

  it('week runs Monday to Sunday, also when today is Sunday', () => {
    const w = weekDates(day('2027-01-03'));
    expect([dateKey(w[0]), dateKey(w[6])]).toEqual(['2026-12-28', '2027-01-03']);
  });

  it('counts across a rest Sunday and does not punish an unfinished today', () => {
    const h = [done('2027-01-02'), done('2027-01-04')];
    expect(streak(h, day('2027-01-05'))).toBe(2);
    expect(streak(h, day('2027-01-06'))).toBe(0);
  });
});

describe('coaching', () => {
  const e = (date: string, effort: Entry['effort']) => done(date, { level: 'build', effort });
  it('steps down after a hard session', () => {
    expect(advice([e('2027-01-04', 'hard')], 'build')?.next).toBe('starter');
  });
  it('steps up only after two easy sessions', () => {
    expect(advice([e('2027-01-04', 'easy')], 'build')).toBeNull();
    expect(advice([e('2027-01-04', 'easy'), e('2027-01-06', 'easy')], 'build')?.next).toBe('full');
  });
});

describe('storage', () => {
  it('survives garbage', () => {
    for (const raw of [null, '{', '3', '{"level":"toString","history":[null,{}]}']) {
      expect(parseState(raw)).toMatchObject({ level: 'starter', history: [], active: null });
    }
  });

  const HOUR = 3600_000;
  const t0 = day('2027-01-04').getTime();

  it('resumes a recent session and rejects bad ones', () => {
    const raw = (index: number) => JSON.stringify({ active: { ...startSession('starter', t0), index } });
    expect(parseState(raw(3), t0 + HOUR).active?.index).toBe(3);
    expect(parseState(raw(3), t0 + 7 * HOUR).active).toBeNull();
    expect(parseState(raw(999), t0).active).toBeNull();
  });

  it('logs a session that crosses midnight on the day it began', () => {
    const start = new Date(2027, 0, 4, 23, 50).getTime();
    const a = moveTo(startSession('starter', start), 1, start + HOUR / 3);
    expect(toEntry(a, 'ok').date).toBe('2027-01-04');
  });

  it('does not count a long pause as training time', () => {
    const a = moveTo(moveTo(startSession('starter', t0), 1, t0 + 60_000), 2, t0 + 3 * HOUR);
    expect(toEntry(a).minutes).toBe(6);
  });

  it('keeps a finished workout whose effort question was never answered', () => {
    const a = moveTo(startSession('starter', t0), buildSteps('starter').length, t0);
    const s = expire({ ...INITIAL, active: a }, t0 + 7 * HOUR);
    expect(s.active).toBeNull();
    expect(s.history).toHaveLength(1);
  });

  it('sets the rest deadline once, on entering the rest', () => {
    const steps = buildSteps('full');
    const rest = steps.findIndex((s) => s.kind === 'rest');
    expect(moveTo(startSession('full', t0), rest, t0).restEndsAt).toBe(t0 + 120_000);
    expect(moveTo(startSession('full', t0), rest + 1, t0).restEndsAt).toBeUndefined();
  });

  it('keeps one record per day and type', () => {
    const h = record([done('2027-01-04', { effort: 'hard' })], done('2027-01-04', { effort: 'ok' }));
    expect(h).toEqual([done('2027-01-04', { effort: 'ok' })]);
  });
});
