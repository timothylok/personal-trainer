import { useEffect, useState } from 'react';
import type { Move } from './data/exercises';
import { GROUP_LABEL } from './data/exercises';
import { Figure, FIGURE_POSES, type FigureName } from './Figure';

/** Alternates the photos in movement order so they read as the exercise; a lone photo stays still. */
export function Demo({ move }: { move: Move }) {
  return move.figure ? <DrawnDemo move={move} figure={move.figure} /> : <PhotoDemo move={move} />;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Moves smoothly from the first pose to the last and back; tapping steps through the key poses. */
function DrawnDemo({ move, figure }: { move: Move; figure: FigureName }) {
  const poses = FIGURE_POSES[figure];
  const last = poses.length - 1;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersStill());

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const start = performance.now();
    const seconds = 1.6 * last;
    const tick = (now: number) => {
      // Out and back, holding briefly at both ends.
      const phase = ((now - start) / 1000 / seconds) % 2;
      const raw = Math.min(1, Math.max(0, (phase > 1 ? 2 - phase : phase) * 1.3 - 0.15));
      setT(raw * raw * (3 - 2 * raw));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, last]);

  const nearest = Math.round(t * last);
  return (
    <figure className="demo">
      <button
        type="button"
        className="demo-frame drawn"
        onClick={() => {
          setPlaying(false);
          setT(((playing ? 0 : nearest + 1) % poses.length) / last);
        }}
        aria-label={`${move.name}動作示意圖，目前：${poses[nearest]}。點一下看下一個姿勢`}
      >
        <Figure name={figure} t={t} />
        <span className="pose">{poses[nearest]}</span>
      </button>
      <figcaption>
        <span>{move.photoNote}</span>
        <button type="button" className="link" onClick={() => setPlaying((p) => !p)}>
          {playing ? '停止動畫' : '播放動畫'}
        </button>
      </figcaption>
    </figure>
  );
}

function PhotoDemo({ move }: { move: Move }) {
  const frames = move.frames.map((f) => `/moves/${f}.jpg`);
  const [frame, setFrame] = useState(0);
  const animated = frames.length > 1;
  const [playing, setPlaying] = useState(() => animated && !prefersStill());

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1100);
    return () => clearInterval(t);
  }, [playing, frames.length]);

  return (
    <figure className="demo">
      <button
        type="button"
        className="demo-frame"
        disabled={!animated}
        onClick={() => {
          setPlaying(false);
          setFrame((f) => (f + 1) % frames.length);
        }}
        aria-label={animated ? `${move.name}示範照片，點一下看下一格` : `${move.name}示範照片`}
      >
        {frames.map((src, i) => (
          <img key={src} src={src} alt="" className={i === frame % frames.length ? 'on' : ''} />
        ))}
      </button>
      <figcaption>
        <span>{move.photoNote ?? '示範照片'}</span>
        {animated && (
          <button type="button" className="link" onClick={() => setPlaying((p) => !p)}>
            {playing ? '停止動畫' : '播放動畫'}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function MoveDetail({ move, starter = false }: { move: Move; starter?: boolean }) {
  return (
    <>
      {move.setup && <p className="setup">{move.setup}</p>}
      {starter && (
        <p className="easier">
          <b>先從簡易版開始：</b>
          {move.easier}。
        </p>
      )}
      <ol className="cues">
        {move.cues.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <dl className="notes">
        <dt>避免</dt>
        <dd>{move.avoid}</dd>
        {!starter && (
          <>
            <dt>簡易版</dt>
            <dd>{move.easier}</dd>
          </>
        )}
        <dt>練到</dt>
        <dd>
          {move.muscles}（{GROUP_LABEL[move.group]}）
        </dd>
        <dt>器材</dt>
        <dd>{move.gear}</dd>
      </dl>
    </>
  );
}

/** One segment per move, coloured by the body area it trains. */
export function BandStrip({ moves, done = -1 }: { moves: Move[]; done?: number }) {
  return (
    <div className="strip" aria-hidden="true">
      {moves.map((m, i) => (
        <i key={m.id} className={`g-${m.group}${done >= 0 && i >= done ? ' todo' : ''}${i === done ? ' now' : ''}`} />
      ))}
    </div>
  );
}

export const doseText = (dose: string, unit: string, perSide: boolean) => `${perSide ? '每邊 ' : ''}${dose} ${unit}`;
