import { describe, expect, it } from 'vitest';
import type { Entry } from './plan';
import { expire, INITIAL, parseState, record, stamp, startSession, type State } from './store';
import { entryKey, newerThan, reconcile, switchAccount, type CloudDoc } from './sync';

const entry = (date: string, at: number, extra: Partial<Entry> = {}): Entry => ({ date, type: 'circuit', level: 'starter', minutes: 20, at, ...extra });
const local = (extra: Partial<State> = {}): State => ({ ...INITIAL, lang: 'zh', syncUid: 'a', ...extra });
const cloud = (...entries: Entry[]): CloudDoc => ({ history: Object.fromEntries(entries.map((e) => [entryKey(e), e])) });
const day = '2027-01-04';

describe('combining devices', () => {
  it('sends history and chosen settings to an empty account, but not untouched defaults', () => {
    const r = reconcile(local({ history: [entry(day, 1)], level: 'build', settingsAt: { level: 5 } }), undefined);
    expect(r.upload).toEqual({ ...cloud(entry(day, 1)), settings: { level: { value: 'build', at: 5 } } });
  });

  it('brings down what another device recorded, without sending it back', () => {
    const r = reconcile(local(), { ...cloud(entry(day, 1)), settings: { level: { value: 'full', at: 5 }, lang: { value: 'en', at: 6 } } });
    expect(r.state).toMatchObject({ level: 'full', lang: 'en', squat: false, settingsAt: { level: 5, lang: 6 } });
    expect(r.state.history).toEqual([entry(day, 1)]);
    expect(r.upload).toBeNull();
  });

  it('keeps the newer record of a day in both directions', () => {
    const here = reconcile(local({ history: [entry(day, 9, { effort: 'ok' })] }), cloud(entry(day, 1, { effort: 'hard' })));
    expect(here.state.history[0].effort).toBe('ok');
    expect(here.upload).toEqual(cloud(entry(day, 9, { effort: 'ok' })));
    const there = reconcile(local({ history: [entry(day, 1, { effort: 'ok' })] }), cloud(entry(day, 9, { effort: 'hard' })));
    expect(there.state.history[0].effort).toBe('hard');
    expect(there.upload).toBeNull();
  });

  it('settles on the second pass, returning the very same state', () => {
    const first = reconcile(local({ history: [entry('2027-01-05', 2)], squat: true, settingsAt: { squat: 3 } }), cloud(entry(day, 1)));
    const doc: CloudDoc = { history: { ...cloud(entry(day, 1)).history, ...first.upload!.history }, settings: first.upload!.settings };
    const second = reconcile(first.state, doc);
    expect(second.state).toBe(first.state);
    expect(second.upload).toBeNull();
  });

  it('drops a queued older record when the server already has a newer one', () => {
    expect(newerThan(cloud(entry(day, 9)), cloud(entry(day, 1)))).toBeNull();
  });

  it('ignores a damaged cloud copy', () => {
    const bad = { history: { x: { date: 'no' } }, settings: { level: { value: 'huge', at: 9 }, squat: { value: true } } } as unknown as CloudDoc;
    const s = local();
    expect(reconcile(s, bad).state).toBe(s);
  });

  it('never uploads undefined values', () => {
    const r = reconcile(local({ history: [entry(day, 1, { effort: undefined })] }), undefined);
    expect('effort' in r.upload!.history![`${day}_circuit`]).toBe(false);
  });
});

describe('settings', () => {
  it('a new laptop with defaults cannot overwrite choices saved before sync existed', () => {
    const phone = parseState(JSON.stringify({ level: 'full', squat: true, lang: INITIAL.lang, syncUid: 'a' }));
    const laptop = reconcile(local({ lang: INITIAL.lang }), undefined);
    expect(laptop.upload).toBeNull();
    const r = reconcile(phone, undefined);
    expect(r.state).toMatchObject({ level: 'full', squat: true });
    expect(r.upload!.settings).toMatchObject({ level: { value: 'full' }, squat: { value: true } });
  });

  it('changing the language does not claim the level was chosen too', () => {
    const s = local();
    const next = stamp(s, { ...s, lang: 'en' }, 7);
    expect(next.settingsAt).toEqual({ lang: 7 });
    expect(reconcile(next, { settings: { level: { value: 'full', at: 1 } } }).state).toMatchObject({ level: 'full', lang: 'en' });
  });

  it('a change here wins even if another device had a fast clock', () => {
    const s = local({ level: 'full', settingsAt: { level: 9999 } });
    expect(stamp(s, { ...s, level: 'build' }, 7).settingsAt.level).toBe(10000);
    expect(record([entry(day, 9999)], entry(day, 7))[0].at).toBe(10000);
  });
});

describe('accounts on one device', () => {
  const store = () => {
    const kept = new Map<string, State>();
    return { load: (u: string) => kept.get(u) ?? null, save: (u: string, s: State) => void kept.set(u, s) };
  };

  it('the first account adopts what is on the device', () => {
    const s = local({ syncUid: undefined, history: [entry(day, 1)] });
    expect(switchAccount(s, 'a', () => null, () => {})).toEqual({ ...s, syncUid: 'a' });
  });

  it('sets one account aside for another and restores it, unsent workouts and all', () => {
    const { load, save } = store();
    const a = local({ history: [entry(day, 1)], level: 'full', active: startSession('full', 5), safetyAccepted: true });
    const b = switchAccount(a, 'b', load, save);
    expect(b).toMatchObject({ history: [], active: null, level: 'starter', syncUid: 'b', safetyAccepted: true });
    expect(switchAccount(b, 'a', load, save)).toEqual(a);
  });

  it('keeps the current account if its data cannot be set aside', () => {
    expect(() => switchAccount(local(), 'b', () => null, () => { throw new Error('full'); })).toThrow();
  });
});

describe('saved state', () => {
  it('keeps sync details across a reload', () => {
    const s = parseState(JSON.stringify(local({ settingsAt: { level: 5 }, history: record([], { date: day, type: 'rest' }) })));
    expect(s).toMatchObject({ settingsAt: { level: 5 }, syncUid: 'a' });
    expect(s.history[0].at).toBeGreaterThan(0);
  });

  it('an abandoned finished workout does not replace a later record from another device', () => {
    const a = { ...startSession('starter', new Date(2027, 0, 4, 7).getTime()), index: 999 };
    const later = entry(day, a.lastAt + 1, { effort: 'ok' });
    // index is past the end, so the workout counts as finished
    expect(expire(local({ active: a, history: [later] }), a.lastAt + 1e9).history).toEqual([later]);
  });
});
