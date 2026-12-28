import { useEffect, useRef, useState } from 'react';
import { BandStrip, Demo, MoveDetail } from './components';
import { buildSteps, movesFor, type Effort } from './lib/plan';
import { moveTo, record, toEntry, type Active, type State } from './lib/store';

interface Props {
  active: Active;
  update: (fn: (s: State) => State) => void;
  onExit: () => void;
}

let audio: AudioContext | undefined;

/** iOS only allows sound after a tap, so every session button calls this. */
export function unlockAudio() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    // No sound available: the screen still shows that time is up.
  }
}

function signal() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  try {
    const osc = audio.createOscillator();
    osc.frequency.value = 880;
    osc.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.25);
  } catch {
    // Same as above: silent, but still visible.
  }
}

/** Counts down against the clock, so time spent with the screen off still counts. */
function Countdown({ seconds, deadline }: { seconds: number; deadline?: number }) {
  const remaining = (end: number) => Math.min(seconds, Math.max(0, Math.ceil((end - Date.now()) / 1000)));
  const [left, setLeft] = useState(() => (deadline === undefined ? seconds : remaining(deadline)));
  const [endsAt, setEndsAt] = useState<number | null>(() => (deadline !== undefined && left > 0 ? deadline : null));
  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const rest = remaining(endsAt);
      setLeft(rest);
      if (rest === 0) {
        signal();
        setEndsAt(null);
      }
    };
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [endsAt]);

  return (
    <div className="countdown">
      <p className="big" role="timer">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </p>
      {endsAt === null && left > 0 && (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            unlockAudio();
            setEndsAt(Date.now() + left * 1000);
          }}
        >
          開始計時
        </button>
      )}
      <p role="status">{left === 0 ? '時間到。' : ''}</p>
    </div>
  );
}

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const take = async () => {
      try {
        const next = await navigator.wakeLock?.request('screen');
        if (gone) void next?.release();
        else lock = next;
      } catch {
        // Refused (low battery, hidden tab): the screen may sleep.
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && void take();
    void take();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, []);
}

const EFFORT_LABEL: Record<Effort, string> = { easy: '很輕鬆', ok: '剛剛好', hard: '很吃力' };

export function Session({ active, update, onExit }: Props) {
  useWakeLock();
  const steps = buildSteps(active.level);
  const step = steps[active.index];
  const top = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [active.index]);

  const go = (delta: number) => {
    unlockAudio();
    // The target comes from the step on screen, so a double tap cannot skip a move.
    const index = Math.max(0, active.index + delta);
    update((s) => (s.active ? { ...s, active: moveTo(s.active, index) } : s));
  };

  const finish = (effort: Effort) => {
    update((s) => ({
      ...s,
      active: null,
      history: record(s.history, toEntry(active, effort)),
    }));
    onExit();
  };

  if (!step) {
    return (
      <main className="session finish">
        <h1 ref={top} tabIndex={-1}>
          做完了
        </h1>
        <p>今天的強度如何？我會照這個調整建議。</p>
        {(Object.keys(EFFORT_LABEL) as Effort[]).map((e) => (
          <button key={e} type="button" className="secondary" onClick={() => finish(e)}>
            {EFFORT_LABEL[e]}
          </button>
        ))}
        <button type="button" className="link" onClick={() => go(-1)}>
          回上一步
        </button>
      </main>
    );
  }

  const moves = movesFor(active.level);
  // Segments already finished in the current round.
  const doneInRound =
    step.kind === 'move' ? step.position - 1 : step.kind === 'warmup' ? 0 : moves.length;

  const title =
    step.kind === 'move' ? step.move.name : step.kind === 'rest' ? '休息一下' : step.drill.name;
  const where =
    step.kind === 'move'
      ? `第 ${step.round} 輪，第 ${step.position} / ${step.count} 個`
      : step.kind === 'rest'
        ? `接下來是第 ${step.nextRound} 輪`
        : step.kind === 'warmup'
          ? '熱身'
          : '收操';

  return (
    <main className="session">
      <header>
        <button type="button" className="link" onClick={onExit}>
          暫停離開
        </button>
        <span>{where}</span>
      </header>
      <BandStrip moves={moves} done={doneInRound} />

      <h1 ref={top} tabIndex={-1}>
        {title}
      </h1>

      {step.kind === 'move' && (
        <>
          <p className="dose">
            {step.move.perSide && <span>每邊</span>}
            <b>{step.dose}</b>
            <span>{step.move.unit}</span>
          </p>
          <Demo key={active.index} move={step.move} />
          <MoveDetail move={step.move} starter={active.level === 'starter'} />
        </>
      )}
      {(step.kind === 'warmup' || step.kind === 'cooldown') && (
        <>
          <p className="how">{step.drill.how}</p>
          <Countdown key={active.index} seconds={step.drill.seconds} />
        </>
      )}
      {step.kind === 'rest' && (
        <>
          <p className="how">喝口水，調整呼吸。</p>
          <Countdown key={active.index} seconds={step.seconds} deadline={active.restEndsAt} />
        </>
      )}

      <nav className="actions">
        <button type="button" className="secondary" onClick={() => go(-1)} disabled={active.index === 0}>
          上一個
        </button>
        <button type="button" className="primary" onClick={() => go(1)}>
          {step.kind === 'rest' ? '開始下一輪' : '完成，下一個'}
        </button>
      </nav>
    </main>
  );
}
