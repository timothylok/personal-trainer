import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Account, AccountPill } from './Account';
import { BandStrip, Demo, LangToggle, MoveDetail } from './components';
import { EXTRA_SQUAT, MOVES, type Group } from './data/exercises';
import { HTML_LANG, LangContext, localize, STRINGS, useI18n } from './i18n';
import {
  advice, dateKey, estimateMinutes, LEVELS, lowerLevel, movesFor, streak, WEEK, weekDates,
  type DayPlan, type Level,
} from './lib/plan';
import { expire, record, startSession, useStore, type State } from './lib/store';
import { Session, unlockAudio } from './Session';
import { StretchList } from './Stretches';
import { useSync, type Sync } from './useSync';
import { STRETCHES } from './data/stretches';
import { DAY_AREAS, pickStretches } from './lib/stretch';

type Route = 'today' | 'week' | 'moves' | 'session';
const ROUTES: Route[] = ['today', 'week', 'moves', 'session'];
const readRoute = (): Route => ROUTES.find((r) => location.hash === `#/${r}`) ?? 'today';
const go = (r: Route) => {
  location.hash = `/${r}`;
};

const dose = (t: (typeof STRINGS)['zh'], amount: string, unit: string, perSide: boolean) =>
  perSide ? t.perSideShort(amount, unit) : `${amount} ${unit}`;

/** Re-reads the date when the app comes back to the foreground, e.g. the next morning. */
function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setToday((t) => (dateKey(t) === dateKey(new Date()) ? t : new Date()));
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}

interface ViewProps {
  state: State;
  update: (fn: (s: State) => State) => void;
  today: Date;
}

function Circuit({ state, update, today, onEasyDay }: ViewProps & { onEasyDay: () => void }) {
  const { t, lang } = useI18n();
  const { active, history } = state;
  // A paused workout keeps its own level and extras, which may differ from the saved choice.
  const level = active?.level ?? state.level;
  const squat = active ? active.squat === true : state.squat;
  const roller = active ? active.roller === true : state.roller;
  const tip = advice(history, level);
  const moves = movesFor(level, squat).map((m) => localize(m, lang));
  const doneToday = history.some((e) => e.date === dateKey(today) && e.type === 'circuit');

  const [confirming, setConfirming] = useState(false);
  const [asking, setAsking] = useState<'feel' | 'tired' | null>(null);
  const lower = lowerLevel(state.level);
  const start = (l: Level = state.level) => {
    unlockAudio();
    update((s) => ({ ...s, active: startSession(l, Date.now(), s.squat, s.roller) }));
    go('session');
  };
  const setLevel = (l: Level) => update((s) => ({ ...s, level: l }));

  return (
    <>
      {!active && (
      <fieldset className="levels">
        <legend>{t.chooseLevel}</legend>
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <label key={l}>
            <input type="radio" name="level" checked={level === l} onChange={() => setLevel(l)} />
            <span>{t.levels[l].label}</span>
          </label>
        ))}
      </fieldset>
      )}
      <p>
        {active && t.activeLevel(t.levels[level].label)}
        {t.levelLine(t.levels[level].summary, estimateMinutes(level, squat, roller))}
        {squat && ` ${t.plusSquat}`}
      </p>
      {!active && (
        <label className="extra">
          <input type="checkbox" checked={state.squat} onChange={(e) => {
            const on = e.target.checked;
            update((s) => ({ ...s, squat: on }));
          }} />
          {t.addSquat}
        </label>
      )}
      {!active && (
        <label className="extra">
          <input type="checkbox" checked={state.roller} onChange={(e) => {
            const on = e.target.checked;
            update((s) => ({ ...s, roller: on }));
          }} />
          {t.addRolling}
        </label>
      )}
      <BandStrip moves={moves} />
      <ul className="legend">
        {(Object.keys(t.groups) as Group[]).filter((g) => moves.some((m) => m.group === g)).map((g) => (
          <li key={g}>
            <i className={`g-${g}`} />
            {t.groups[g]}
          </li>
        ))}
      </ul>

      {!active && (
        <p className="check">
          {t.check}
        </p>
      )}

      {tip && !active && (
        <div className="coach">
          <p>{t.advice[tip.key]}</p>
          {tip.next && (
            <button type="button" className="secondary" onClick={() => setLevel(tip.next!)}>
              {t.useLevel(t.levels[tip.next].label)}
            </button>
          )}
        </div>
      )}

      {doneToday && !active && <p className="done-note">{t.doneToday}</p>}
      {asking ? (
        <section
          className="feel"
          aria-live="polite"
          // The question appears below the fold on phones.
          ref={(el) => el?.scrollIntoView({ block: 'nearest' })}
          key={asking}
        >
          {asking === 'feel' ? (
            <>
              <h2>{t.feelAsk}</h2>
              <button type="button" className="secondary" onClick={() => start()}>{t.feel.fresh}</button>
              <button type="button" className="secondary" onClick={() => start()}>{t.feel.normal}</button>
              <button type="button" className="secondary" onClick={() => setAsking('tired')}>{t.feel.tired}</button>
            </>
          ) : (
            <>
              <p>{lower ? t.tiredLower(t.levels[lower].label) : t.tiredStarter}</p>
              <button type="button" className="primary" onClick={lower ? () => start(lower) : onEasyDay}>
                {lower ? t.doLower(t.levels[lower].label) : t.doMobility}
              </button>
              <button type="button" className="secondary" onClick={() => start()}>{t.keepLevel}</button>
            </>
          )}
          <button type="button" className="link" onClick={() => {
            setAsking(null);
            setConfirming(false);
          }}>{t.cancel}</button>
        </section>
      ) : active ? (
        <div className="start">
          <button
            type="button"
            className="primary"
            onClick={() => {
              unlockAudio();
              go('session');
            }}
          >
            {t.resume}
          </button>
          <button type="button" className="link" onClick={confirming ? () => setAsking('feel') : () => setConfirming(true)}>
            {confirming ? t.restartConfirm : t.restart}
          </button>
        </div>
      ) : (
        <div className="start">
          <button type="button" className="primary" onClick={() => setAsking('feel')}>
            {doneToday ? t.again : t.start}
          </button>
        </div>
      )}

      <h2>{t.todaysMoves}</h2>
      <ol className="list">
        {moves.map((m) => (
          <li key={m.id} className={`g-${m.group}`}>
            <span>{m.name}</span>
            <span>{dose(t, level === 'starter' ? m.starterDose : m.dose, m.unit, m.perSide)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function Light({ plan, state, update, today }: ViewProps & { plan: DayPlan }) {
  const { t } = useI18n();
  const key = dateKey(today);
  const done = state.history.some((e) => e.date === key && e.type === plan.type);
  const areas = plan.type === 'cardio' || plan.type === 'mobility' ? DAY_AREAS[plan.type] : [];
  return (
    <>
      <ul className="tasks">
        {t.days[plan.key].tasks.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
      {done ? (
        <p className="done-note">{t.lightDone}</p>
      ) : (
        <div className="start">
          <button
            type="button"
            className="primary"
            onClick={() => update((s) => ({ ...s, history: record(s.history, { date: key, type: plan.type }) }))}
          >
            {plan.type === 'rest' ? t.markRest : t.markDone}
          </button>
        </div>
      )}
      {areas.length > 0 && (
        <>
          <h2>{t.suggested}</h2>
          <p className="targets">{t.stretchHow}</p>
          <StretchList stretches={pickStretches(areas)} />
        </>
      )}
    </>
  );
}

function Today(props: ViewProps) {
  const { state, today, update } = props;
  const { t } = useI18n();
  const plan = WEEK[today.getDay()];
  const planned = t.days[plan.key];
  const [override, setOverride] = useState(false);
  const [easy, setEasy] = useState<boolean | null>(null);
  const didCircuit = state.history.some((e) => e.date === dateKey(today) && e.type === 'circuit');
  const didEasy =
    plan.type === 'circuit' && state.history.some((e) => e.date === dateKey(today) && e.type === 'mobility');
  // An explicit tap wins; otherwise a logged easy day keeps showing after a reload.
  const showEasy = !didCircuit && !state.active && (easy ?? didEasy);
  const circuit = plan.type === 'circuit' || override || didCircuit || state.active !== null;
  const run = streak(state.history, today);

  return (
    <main>
      <p className="date">
        {t.date(today)}
        {run > 1 && <strong>{t.streak(run)}</strong>}
      </p>
      <h1>{showEasy ? t.days.mobility.title : circuit ? t.days.circuit.title : planned.title}</h1>
      <p className="why">
        {showEasy
          ? t.days.mobility.why
          : circuit && plan.type !== 'circuit'
            ? (didCircuit ? t.insteadDone : t.insteadPlanned)(planned.title)
            : planned.why}
      </p>

      {!state.safetyAccepted && (
        <section className="safety">
          <h2>{t.safetyTitle}</h2>
          <p>
            {t.safetyBody}
          </p>
          <button type="button" className="secondary" onClick={() => update((s) => ({ ...s, safetyAccepted: true }))}>
            {t.safetyOk}
          </button>
        </section>
      )}

      {state.safetyAccepted &&
        (showEasy ? (
          <>
            <Light {...props} plan={{ type: 'mobility', key: 'mobility' }} />
            <button type="button" className="link" onClick={() => setEasy(false)}>
              {t.circuitInstead}
            </button>
          </>
        ) : circuit ? (
          <Circuit {...props} onEasyDay={() => setEasy(true)} />
        ) : (
          <>
            <Light {...props} plan={plan} />
            <button type="button" className="link" onClick={() => setOverride(true)}>
              {t.circuitInstead}
            </button>
          </>
        ))}
    </main>
  );
}

function Week({ state, today, sync }: ViewProps & { sync: Sync | null }) {
  const { t } = useI18n();
  const recent = [...state.history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  return (
    <main>
      <h1>{t.weekTitle}</h1>
      {sync && <Account key={sync.email ?? 'signed-out'} sync={sync} />}
      <p className="why">{t.weekWhy}</p>
      <ol className="week">
        {weekDates(today).map((d) => {
          const key = dateKey(d);
          const plan = WEEK[d.getDay()];
          const done = state.history.filter((e) => e.date === key);
          const isToday = key === dateKey(today);
          return (
            <li key={key} className={isToday ? 'today' : ''} aria-current={isToday ? 'date' : undefined}>
              <b>{t.weekday(d)}</b>
              <span>
                {done.some((e) => e.type === 'circuit')
                  ? t.days.circuit.title
                  : done.length && !done.some((e) => e.type === plan.type)
                    ? t.days[done[0].type].title
                    : t.days[plan.key].title}
              </span>
              <em>{done.length ? t.complete : isToday ? t.today : ''}</em>
            </li>
          );
        })}
      </ol>
      <h2>{t.recent}</h2>
      {recent.length === 0 ? (
        <p>{t.noHistory}</p>
      ) : (
        <ul className="history">
          {recent.map((e) => (
            <li key={e.date + e.type}>
              <span>{e.date}</span>
              <span>
                {e.type === 'circuit'
                  ? t.historyCircuit(t.levels[e.level ?? 'starter']?.label, e.minutes ?? '–')
                  : t.days[e.type].title}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="fine">{sync?.email ? t.sync.historyNote : t.historyNote}</p>
    </main>
  );
}

function Moves() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <main>
      <h1>{t.movesTitle}</h1>
      <p className="why">{t.movesWhy}</p>
      <ul className="library">
        {MOVES.map((move) => localize(move, lang)).map((m) => (
          <li key={m.id} className={`g-${m.group}`}>
            <h2>
              <button type="button" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
                <span>
                  {m.id}. {m.name}
                </span>
                <span>{dose(t, m.dose, m.unit, m.perSide)}</span>
              </button>
            </h2>
            {open === m.id && (
              <div className="detail">
                <Demo move={m} />
                <MoveDetail move={m} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <h2>{t.extraTitle}</h2>
      <div className={`extra-move g-${EXTRA_SQUAT.group}`}>
        <h3>{localize(EXTRA_SQUAT, lang).name}</h3>
        <Demo move={localize(EXTRA_SQUAT, lang)} />
        <MoveDetail move={localize(EXTRA_SQUAT, lang)} />
      </div>
      <h2>{t.stretchTitle}</h2>
      <p className="targets">{t.stretchHow}</p>
      <StretchList stretches={STRETCHES} />
      <p className="fine">
        {t.creditBefore}
        <a href="https://github.com/yuhonas/free-exercise-db">free-exercise-db</a>
        {t.creditAfter}
      </p>
    </main>
  );
}

export default function App() {
  const { state, update, write, saveFailed } = useStore();
  const today = useToday();
  const [route, setRoute] = useState<Route>(readRoute);
  const sync = useSync(state, write);

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const check = () => document.visibilityState === 'visible' && update(expire);
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [update]);

  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW();

  const { lang } = state;
  const t = STRINGS[lang];
  const toggle = () => update((s) => ({ ...s, lang: s.lang === 'zh' ? 'en' : 'zh' }));
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = STRINGS[lang].appName;
  }, [lang]);

  const inSession = route === 'session' && state.active !== null;
  const view = route === 'session' ? 'today' : route;

  return (
    <LangContext.Provider value={{ lang, toggle }}>
      {saveFailed && (
        <p className="warn" role="alert">
          {t.saveFailed}
        </p>
      )}
      <LangToggle>
        {sync && !inSession && view !== 'week' && (
          <>
            <AccountPill sync={sync} />
            {sync.error && <span role="alert">{t.sync[sync.error]}</span>}
          </>
        )}
      </LangToggle>
      {inSession ? (
        <Session active={state.active!} update={update} onExit={() => go('today')} />
      ) : (
        <>
          {updateReady && (
            <p className="update" role="status">
              {t.updateReady}
              <button type="button" className="link" onClick={() => void updateServiceWorker(true)}>
                {t.updateNow}
              </button>
            </p>
          )}
          {view === 'today' && <Today state={state} update={update} today={today} />}
          {view === 'week' && <Week state={state} update={update} today={today} sync={sync} />}
          {view === 'moves' && <Moves />}
          <nav className="tabs">
            {(['today', 'week', 'moves'] as const).map((r) => (
              <a key={r} href={`#/${r}`} aria-current={view === r ? 'page' : undefined}>
                {t.tabs[r]}
              </a>
            ))}
          </nav>
        </>
      )}
    </LangContext.Provider>
  );
}
