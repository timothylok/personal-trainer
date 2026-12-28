import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { BandStrip, Demo, MoveDetail, doseText } from './components';
import { MOVES, GROUP_LABEL, type Group } from './data/exercises';
import {
  advice, dateKey, estimateMinutes, LEVELS, movesFor, streak, WEEK, weekDates,
  type DayPlan, type Level,
} from './lib/plan';
import { expire, record, startSession, useStore, type State } from './lib/store';
import { Session, unlockAudio } from './Session';

type Route = 'today' | 'week' | 'moves' | 'session';
const ROUTES: Route[] = ['today', 'week', 'moves', 'session'];
const readRoute = (): Route => ROUTES.find((r) => location.hash === `#/${r}`) ?? 'today';
const go = (r: Route) => {
  location.hash = `/${r}`;
};
const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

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

function Circuit({ state, update, today }: ViewProps) {
  const { level, active, history } = state;
  const tip = advice(history, level);
  const moves = movesFor(level);
  const doneToday = history.some((e) => e.date === dateKey(today) && e.type === 'circuit');

  const [confirming, setConfirming] = useState(false);
  const start = () => {
    unlockAudio();
    update((s) => ({ ...s, active: startSession(s.level) }));
    go('session');
  };
  const setLevel = (l: Level) => update((s) => ({ ...s, level: l }));

  return (
    <>
      {!active && (
      <fieldset className="levels">
        <legend>選擇強度</legend>
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <label key={l}>
            <input type="radio" name="level" checked={level === l} onChange={() => setLevel(l)} />
            <span>{LEVELS[l].label}</span>
          </label>
        ))}
      </fieldset>
      )}
      <p>
        {active && `${LEVELS[level].label}：`}
        {LEVELS[level].summary}，約 {estimateMinutes(level)} 分鐘（含熱身與收操）。
      </p>
      <BandStrip moves={moves} />
      <ul className="legend">
        {(Object.keys(GROUP_LABEL) as Group[]).filter((g) => moves.some((m) => m.group === g)).map((g) => (
          <li key={g}>
            <i className={`g-${g}`} />
            {GROUP_LABEL[g]}
          </li>
        ))}
      </ul>

      {!active && (
        <p className="check">
          選做完還能再做 3 下的重量。開始前檢查彈力帶沒有裂痕，固定點拉一下不會鬆脫。
        </p>
      )}

      {tip && !active && (
        <div className="coach">
          <p>{tip.text}</p>
          {tip.next && (
            <button type="button" className="secondary" onClick={() => setLevel(tip.next!)}>
              改用{LEVELS[tip.next].label}
            </button>
          )}
        </div>
      )}

      {doneToday && !active && <p className="done-note">今天的循環訓練完成了。</p>}
      {active ? (
        <div className="start">
          <button
            type="button"
            className="primary"
            onClick={() => {
              unlockAudio();
              go('session');
            }}
          >
            繼續訓練
          </button>
          <button type="button" className="link" onClick={confirming ? start : () => setConfirming(true)}>
            {confirming ? '確定清除進度，重新開始' : '從頭開始'}
          </button>
        </div>
      ) : (
        <div className="start">
          <button type="button" className="primary" onClick={start}>
            {doneToday ? '再做一次' : '開始訓練'}
          </button>
        </div>
      )}

      <h2>今天的動作</h2>
      <ol className="list">
        {moves.map((m) => (
          <li key={m.id} className={`g-${m.group}`}>
            <span>{m.name}</span>
            <span>{doseText(level === 'starter' ? m.starterDose : m.dose, m.unit, m.perSide)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function Light({ plan, state, update, today }: ViewProps & { plan: DayPlan }) {
  const key = dateKey(today);
  const done = state.history.some((e) => e.date === key && e.type === plan.type);
  return (
    <>
      <ul className="tasks">
        {plan.tasks.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {done ? (
        <p className="done-note">今天已完成。</p>
      ) : (
        <div className="start">
          <button
            type="button"
            className="primary"
            onClick={() => update((s) => ({ ...s, history: record(s.history, { date: key, type: plan.type }) }))}
          >
            {plan.type === 'rest' ? '記下今天有休息' : '標記完成'}
          </button>
        </div>
      )}
    </>
  );
}

function Today(props: ViewProps) {
  const { state, today, update } = props;
  const plan = WEEK[today.getDay()];
  const [override, setOverride] = useState(false);
  const didCircuit = state.history.some((e) => e.date === dateKey(today) && e.type === 'circuit');
  const circuit = plan.type === 'circuit' || override || didCircuit || state.active !== null;
  const run = streak(state.history, today);

  return (
    <main>
      <p className="date">
        {today.getMonth() + 1} 月 {today.getDate()} 日，星期{DAY_NAMES[today.getDay()]}
        {run > 1 && <strong>連續 {run} 天</strong>}
      </p>
      <h1>{circuit ? '全身循環訓練' : plan.title}</h1>
      <p className="why">{circuit && plan.type !== 'circuit'
          ? didCircuit
            ? `原訂是${plan.title}，你改做了循環訓練。明天讓身體恢復。`
            : `原訂是${plan.title}。身體有恢復好再練。`
          : plan.why}</p>

      {!state.safetyAccepted && (
        <section className="safety">
          <h2>開始前先確認</h2>
          <p>
            有心臟病、高血壓、關節或背部傷病、懷孕，或很久沒運動，請先問過醫師。訓練中出現胸痛、頭暈、異常喘或關節刺痛，立刻停止。
          </p>
          <button type="button" className="secondary" onClick={() => update((s) => ({ ...s, safetyAccepted: true }))}>
            我了解了
          </button>
        </section>
      )}

      {state.safetyAccepted &&
        (circuit ? (
          <Circuit {...props} />
        ) : (
          <>
            <Light {...props} plan={plan} />
            <button type="button" className="link" onClick={() => setOverride(true)}>
              今天改做循環訓練
            </button>
          </>
        ))}
    </main>
  );
}

function Week({ state, today }: ViewProps) {
  const recent = [...state.history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  return (
    <main>
      <h1>本週計畫</h1>
      <p className="why">三天循環、兩天有氧、一天活動度、一天休息。同樣的肌群隔天再練。</p>
      <ol className="week">
        {weekDates(today).map((d) => {
          const key = dateKey(d);
          const plan = WEEK[d.getDay()];
          const done = state.history.filter((e) => e.date === key);
          const isToday = key === dateKey(today);
          return (
            <li key={key} className={isToday ? 'today' : ''} aria-current={isToday ? 'date' : undefined}>
              <b>{DAY_NAMES[d.getDay()]}</b>
              <span>{done.some((e) => e.type === 'circuit') ? '全身循環訓練' : plan.title}</span>
              <em>{done.length ? '完成' : isToday ? '今天' : ''}</em>
            </li>
          );
        })}
      </ol>
      <h2>最近紀錄</h2>
      {recent.length === 0 ? (
        <p>還沒有紀錄。完成今天的計畫後會出現在這裡。</p>
      ) : (
        <ul className="history">
          {recent.map((e) => (
            <li key={e.date + e.type}>
              <span>{e.date}</span>
              <span>
                {e.type === 'circuit'
                  ? `循環訓練（${LEVELS[e.level ?? 'starter']?.label}）${e.minutes ?? '–'} 分鐘`
                  : WEEK.find((p) => p.type === e.type)?.title}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="fine">紀錄只存在這支手機的瀏覽器裡。清除網站資料會一併刪除。</p>
    </main>
  );
}

function Moves() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <main>
      <h1>17 個動作</h1>
      <p className="why">新手先挑熟悉的幾個，姿勢穩了再加量。</p>
      <ul className="library">
        {MOVES.map((m) => (
          <li key={m.id} className={`g-${m.group}`}>
            <h2>
              <button type="button" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
                <span>
                  {m.id}. {m.name}
                </span>
                <span>{doseText(m.dose, m.unit, m.perSide)}</span>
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
      <p className="fine">
        #10、#12、#16 的示意圖由本 App 繪製，其餘照片來自開源專案 <a href="https://github.com/yuhonas/free-exercise-db">free-exercise-db</a>。動作指導為本 App 撰寫，不能取代現場教練或醫療建議。
      </p>
    </main>
  );
}

export default function App() {
  const { state, update, saveFailed } = useStore();
  const today = useToday();
  const [route, setRoute] = useState<Route>(readRoute);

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

  const inSession = route === 'session' && state.active !== null;
  const view = route === 'session' ? 'today' : route;

  return (
    <>
      {saveFailed && (
        <p className="warn" role="alert">
          這個瀏覽器無法儲存紀錄。請關閉無痕模式或清出空間。
        </p>
      )}
      {inSession ? (
        <Session active={state.active!} update={update} onExit={() => go('today')} />
      ) : (
        <>
          {updateReady && (
            <p className="update" role="status">
              有新版本。
              <button type="button" className="link" onClick={() => void updateServiceWorker(true)}>
                立即更新
              </button>
            </p>
          )}
          {view === 'today' && <Today state={state} update={update} today={today} />}
          {view === 'week' && <Week state={state} update={update} today={today} />}
          {view === 'moves' && <Moves />}
          <nav className="tabs">
            {([['today', '今天'], ['week', '本週'], ['moves', '動作']] as const).map(([r, label]) => (
              <a key={r} href={`#/${r}`} aria-current={view === r ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </>
      )}
    </>
  );
}
