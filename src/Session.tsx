import { useEffect, useRef, useState } from 'react';
import { BandStrip, Demo, MoveDetail } from './components';
import { localize, useI18n } from './i18n';
import { StretchPhoto } from './Stretches';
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
function Countdown({ seconds, deadline, sides = false }: { seconds: number; deadline?: number; sides?: boolean }) {
  const { t } = useI18n();
  const remaining = (end: number) => Math.min(seconds, Math.max(0, Math.ceil((end - Date.now()) / 1000)));
  const [left, setLeft] = useState(() => (deadline === undefined ? seconds : remaining(deadline)));
  const [endsAt, setEndsAt] = useState<number | null>(() => (deadline !== undefined && left > 0 ? deadline : null));
  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const rest = remaining(endsAt);
      setLeft((before) => {
        // Two-sided holds buzz at the halfway point.
        if (sides && before > seconds / 2 && rest <= seconds / 2 && rest > 0) signal();
        return rest;
      });
      if (rest === 0) {
        signal();
        setEndsAt(null);
      }
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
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
          {t.startTimer}
        </button>
      )}
      <p role="status">{left === 0 ? t.timeUp : sides && left <= seconds / 2 ? t.switchSide : ''}</p>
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

const EFFORTS: Effort[] = ['easy', 'ok', 'hard'];

export function Session({ active, update, onExit }: Props) {
  useWakeLock();
  const { t, lang } = useI18n();
  const steps = buildSteps(active.level, active.squat, active.roller);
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
          {t.doneTitle}
        </h1>
        <p>{t.effortAsk}</p>
        {EFFORTS.map((e) => (
          <button key={e} type="button" className="secondary" onClick={() => finish(e)}>
            {t.effort[e]}
          </button>
        ))}
        <button type="button" className="link" onClick={() => go(-1)}>
          {t.backStep}
        </button>
      </main>
    );
  }

  const moves = movesFor(active.level, active.squat);
  // Segments already finished in the current round.
  const doneInRound =
    step.kind === 'move' ? step.position - 1 : step.kind === 'warmup' ? 0 : moves.length;

  const move = step.kind === 'move' ? localize(step.move, lang) : null;
  const drill = step.kind === 'warmup' || step.kind === 'cooldown' ? (lang === 'en' ? step.drill.en : step.drill) : null;
  const title = move?.name ?? drill?.name ?? t.restTitle;
  const where =
    step.kind === 'move'
      ? t.whereMove(step.round, step.position, step.count)
      : step.kind === 'rest'
        ? t.whereRest(step.nextRound)
        : step.kind === 'warmup'
          ? t.whereWarmup(t.phases[step.phase].name)
          : t.cooldown;

  return (
    <main className="session">
      <header>
        <button type="button" className="link" onClick={onExit}>
          {t.pauseLeave}
        </button>
        <span>{where}</span>
      </header>
      <BandStrip moves={moves} done={doneInRound} />

      <h1 ref={top} tabIndex={-1}>
        {title}
      </h1>

      {step.kind === 'move' && move && (
        <>
          <p className="dose">
            {move.perSide && t.perSideBefore && <span>{t.perSideBefore}</span>}
            <b>{step.dose}</b>
            <span>{move.unit}</span>
            {move.perSide && t.perSideAfter && <span>{t.perSideAfter}</span>}
          </p>
          <Demo key={active.index} move={move} />
          <MoveDetail move={move} starter={active.level === 'starter'} />
        </>
      )}
      {step.kind === 'warmup' && drill && (
        <>
          <p className="phase">{t.phases[step.phase].why}</p>
          {step.drill.perSide && <p className="hold">{t.eachSideFor(step.drill.seconds / 2)}</p>}
          <Countdown key={active.index} seconds={step.drill.seconds} sides={step.drill.perSide} />
          <p className="how">{drill.how}</p>
          {(step.drill.frames || step.drill.figure) && (
            <Demo key={`demo-${active.index}`} move={{ name: drill.name, frames: step.drill.frames ?? [], figure: step.drill.figure }} />
          )}
          {step.phase === 'release' && (
            <>
              <p className="targets">{t.rollHow}</p>
              <button type="button" className="link" onClick={() => go(steps.findIndex((s) => s.kind === 'warmup' && s.phase !== 'release') - active.index)}>
                {t.skipRolling}
              </button>
            </>
          )}
        </>
      )}
      {step.kind === 'cooldown' && (
        <>
          {step.drill.stretch && drill && (
            <>
              <p className="hold">{step.drill.stretch.perSide ? t.holdEachSide : t.hold}</p>
              <Countdown key={active.index} seconds={step.drill.seconds} sides={step.drill.stretch.perSide} />
              <StretchPhoto key={active.index} frame={step.drill.stretch.frame} name={drill.name} />
            </>
          )}
          <p className="how">{drill?.how}</p>
          {!step.drill.stretch && <Countdown key={active.index} seconds={step.drill.seconds} />}
          {step.drill.stretch && (
            <p className="targets">
              {t.stretchHow} {t.targets(step.drill.stretch.areas.map((a) => t.areas[a]))}
            </p>
          )}
          <button type="button" className="link" onClick={() => go(steps.length - active.index)}>
            {t.skipCooldown}
          </button>
        </>
      )}
      {step.kind === 'rest' && (
        <>
          <p className="how">{t.restHow}</p>
          <Countdown key={active.index} seconds={step.seconds} deadline={active.restEndsAt} />
        </>
      )}

      <nav className="actions">
        <button type="button" className="secondary" onClick={() => go(-1)} disabled={active.index === 0}>
          {t.previous}
        </button>
        <button type="button" className="primary" onClick={() => go(1)}>
          {step.kind === 'rest' ? t.nextRound : t.next}
        </button>
      </nav>
    </main>
  );
}
