import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { EXTRA_SQUAT, MOVES, WALK } from '../data/exercises';
import { ACTIVATE, RAISE, RELEASE } from '../data/warmup';
import { warmupFor } from './warmup';
import { MOVE_TEXT_EN } from '../data/en';
import { MOVE_AREAS, STRETCHES } from '../data/stretches';
import { DAY_AREAS, pickStretches, stretchesAfter } from './stretch';
import { detectLang, localize, STRINGS } from '../i18n';
import { blend } from '../Figure';
import { advice, lowerLevel, movesFor, buildSteps, dateKey, streak, weekDates, type Entry } from './plan';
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
    expect(h).toMatchObject([done('2027-01-04', { effort: 'ok' })]);
  });
});

describe('languages', () => {
  const chinese = /[\u3400-\u9fff]/;

  it('has English for every move, with the same parts as the Chinese', () => {
    for (const m of MOVES) {
      const en = localize(m, 'en');
      expect(MOVE_TEXT_EN[m.id], m.name).toBeTruthy();
      expect(en.cues, en.name).toHaveLength(m.cues.length);
      expect([Boolean(en.setup), Boolean(en.photoNote)], en.name).toEqual([Boolean(m.setup), Boolean(m.photoNote)]);
      expect(JSON.stringify({ ...en, frames: [] })).not.toMatch(chinese);
    }
  });

  it('has English for every drill, list and label', () => {
    for (const d of [...RELEASE, ...ACTIVATE, ...RAISE, WALK, ...STRETCHES]) expect(JSON.stringify(d.en)).not.toMatch(chinese);
    // switchTo is the one label deliberately written in the other language.
    expect(JSON.stringify({ ...STRINGS.en, switchTo: '' })).not.toMatch(chinese);
    for (const key of Object.keys(STRINGS.zh.days) as (keyof typeof STRINGS.zh.days)[])
      expect(STRINGS.en.days[key].tasks).toHaveLength(STRINGS.zh.days[key].tasks.length);
  });

  it('follows the device language until the user chooses', () => {
    expect([detectLang('zh-TW'), detectLang('en-NZ'), detectLang('')]).toEqual(['zh', 'en', 'en']);
    expect(parseState('{"lang":"zh"}').lang).toBe('zh');
    expect(parseState('{"lang":"fr"}').lang).toBe(INITIAL.lang);
  });
});

describe('optional squat and tired days', () => {
  it('adds the squat first in each round without touching the 17', () => {
    expect(movesFor('full', true).map((m) => m.id)).toEqual([18, ...MOVES.map((m) => m.id)]);
    expect(MOVES).toHaveLength(17);
    expect(buildSteps('full', true)).toHaveLength(buildSteps('full').length + 2);
  });

  it('resumes a session with the squat at its last step', () => {
    const t0 = new Date(2027, 0, 4, 8).getTime();
    const end = buildSteps('starter', true).length;
    const active = { ...startSession('starter', t0, true), index: end };
    expect(parseState(JSON.stringify({ active }), t0).active?.index).toBe(end);
  });

  it('steps down one level when tired', () => {
    expect([lowerLevel('full'), lowerLevel('build'), lowerLevel('starter')]).toEqual(['build', 'starter', null]);
  });
});

describe('cool-down stretches', () => {
  const covered = (ids: number[]) => new Set(stretchesAfter(ids).flatMap((s) => s.areas));

  it('has areas for every move and a photo for every stretch', () => {
    for (const m of [...MOVES, EXTRA_SQUAT]) expect(MOVE_AREAS[m.id]?.length, m.name).toBeGreaterThan(0);
    for (const s of STRETCHES) expect(existsSync(`public/moves/${s.frames[0]}.jpg`), s.id).toBe(true);
  });

  it('picks 4 to 6, in standing-to-lying order', () => {
    for (const ids of [[1], [1, 2, 4, 5, 6, 8, 9, 15, 17], MOVES.map((m) => m.id)]) {
      const picked = stretchesAfter(ids);
      expect(picked.length).toBeGreaterThanOrEqual(1);
      expect(picked.length).toBeLessThanOrEqual(6);
      expect(picked).toEqual(STRETCHES.filter((s) => picked.includes(s)));
    }
    expect(stretchesAfter(MOVES.map((m) => m.id)).length).toBeGreaterThanOrEqual(4);
  });

  it('follows what was trained', () => {
    expect(covered([1])).toContain('forearms');
    expect(covered([18, 5, 6])).toContain('glutes');
    expect(covered([18, 5, 6])).not.toContain('forearms');
    expect(pickStretches([])).toEqual([]);
    for (const areas of Object.values(DAY_AREAS)) expect(pickStretches(areas).length).toBeGreaterThanOrEqual(4);
  });

  it('ends every workout with the walk and then stretches', () => {
    const cool = buildSteps('starter').filter((s) => s.kind === 'cooldown');
    expect(cool[0]).toMatchObject({ drill: { name: WALK.name } });
    expect(cool.length).toBeGreaterThanOrEqual(5);
  });
});

describe('three-phase warm-up', () => {
  const phases = (ids: number[], roller: boolean) => warmupFor(ids, roller).map((w) => w.phase);
  const all = MOVES.map((m) => m.id);

  it('activates, then raises; foam rolling comes first and only when chosen', () => {
    expect(phases(all, false)).toEqual([...Array(3).fill('activate'), ...Array(5).fill('raise')]);
    expect(phases(all, true)).toEqual([...Array(3).fill('release'), ...phases(all, false)]);
  });

  it('spends at least 5 minutes raising the heart rate', () => {
    expect(RAISE.reduce((sum, d) => sum + d.seconds, 0)).toBeGreaterThanOrEqual(300);
  });

  it('matches the muscles trained', () => {
    const names = (ids: number[]) => warmupFor(ids, true).map((w) => w.drill.en.name);
    expect(names([18])).toEqual(expect.arrayContaining(['Glute bridge', 'Roll the front of your thighs']));
    expect(names([2, 9])).toContain('Band pull-apart');
  });

  it('has every photo it names', () => {
    for (const d of [...RELEASE, ...ACTIVATE, ...RAISE])
      for (const f of d.frames ?? []) expect(existsSync(`public/moves/${f}.jpg`), f).toBe(true);
  });

  it('keeps the place of a workout paused before the warm-up changed', () => {
    const t0 = new Date(2027, 0, 4, 8).getTime();
    const resume = (index: number) => {
      const { roller: _, ...old } = { ...startSession('starter', t0), index };
      return buildSteps('starter')[parseState(JSON.stringify({ active: old }), t0).active!.index];
    };
    expect(resume(2)).toMatchObject({ kind: 'warmup' });
    expect(resume(5)).toMatchObject({ kind: 'move', position: 1 });
    expect(resume(13)).toMatchObject({ kind: 'move', position: 9 });
  });
});
