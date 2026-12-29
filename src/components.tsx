import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Move } from './data/exercises';
import { Figure, type FigureName } from './Figure';
import { useI18n } from './i18n';

/** Alternates the photos in movement order so they read as the exercise; a lone photo stays still. */
export function Demo({ move }: { move: Pick<Move, 'name' | 'frames' | 'figure' | 'photoNote' | 'video' | 'videoNote'> }) {
  if (move.video) return <VideoDemo key={move.video} move={move} video={move.video} />;
  return <StillDemo move={move} />;
}

/** The drawing or photos, for moves without a clip and when a clip cannot load. */
function StillDemo({ move }: { move: Pick<Move, 'name' | 'frames' | 'figure' | 'photoNote'> }) {
  return move.figure ? <DrawnDemo move={move} figure={move.figure} /> : <PhotoDemo move={move} />;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A looping, silent clip. It is fetched whole and played from memory: the offline cache cannot answer
 * the partial requests Safari makes for video.
 */
function VideoDemo({ move, video }: { move: Pick<Move, 'name' | 'frames' | 'figure' | 'photoNote' | 'videoNote'>; video: string }) {
  const { t: text } = useI18n();
  const player = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(() => !prefersStill());

  useEffect(() => {
    let url: string | undefined;
    let gone = false;
    fetch(`/videos/${video}.mp4`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [video]);

  useEffect(() => {
    const el = player.current;
    if (!el || !src) return;
    if (!playing) el.pause();
    else el.play().catch(() => setPlaying(false));
  }, [playing, src]);

  if (failed) return <StillDemo move={move} />;
  return (
    <figure className="demo">
      <button type="button" className="demo-frame video" onClick={() => setPlaying((p) => !p)} aria-label={text.videoLabel(move.name)}>
        {src && <video ref={player} src={src} muted loop playsInline onError={() => setFailed(true)} />}
      </button>
      <figcaption>
        <span>{move.videoNote}</span>
        <button type="button" className="link" onClick={() => setPlaying((p) => !p)}>
          {playing ? text.stop : text.play}
        </button>
      </figcaption>
      <p className="credit">
        {text.videoModel}
        <a href="https://skfb.ly/osTu7">“Third Person Animations”</a> · Artem_Dubinin ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · {text.videoChanges}
      </p>
    </figure>
  );
}

/** Moves smoothly from the first pose to the last and back; tapping steps through the key poses. */
function DrawnDemo({ move, figure }: { move: Pick<Move, 'name' | 'photoNote'>; figure: FigureName }) {
  const { t: text } = useI18n();
  const poses = text.poses[figure];
  const last = poses.length - 1;
  // A loop runs round and round; the others go out to the last pose and back.
  const loop = figure === 'circles';
  const [t, setT] = useState(loop ? 0.25 : 0);
  const [playing, setPlaying] = useState(() => !prefersStill());

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const start = performance.now();
    const seconds = 1.6 * last;
    const tick = (now: number) => {
      if (loop) {
        setT(((now - start) / 12000) % 1);
        frame = requestAnimationFrame(tick);
        return;
      }
      // Out and back, holding briefly at both ends.
      const phase = ((now - start) / 1000 / seconds) % 2;
      const raw = Math.min(1, Math.max(0, (phase > 1 ? 2 - phase : phase) * 1.3 - 0.15));
      setT(raw * raw * (3 - 2 * raw));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, last, loop]);

  const nearest = loop ? Math.floor(t * poses.length) : Math.round(t * last);
  return (
    <figure className="demo">
      <button
        type="button"
        className="demo-frame drawn"
        onClick={() => {
          setPlaying(false);
          const next = (playing ? 0 : nearest + 1) % poses.length;
          setT(loop ? (next + 0.5) / poses.length : next / last);
        }}
        aria-label={text.drawnLabel(move.name, poses[nearest])}
      >
        <Figure name={figure} t={t} labels={[text.sideView, text.headView]} />
        <span className="pose">{poses[nearest]}</span>
      </button>
      <figcaption>
        <span>{move.photoNote}</span>
        <button type="button" className="link" onClick={() => setPlaying((p) => !p)}>
          {playing ? text.stop : text.play}
        </button>
      </figcaption>
    </figure>
  );
}

function PhotoDemo({ move }: { move: Pick<Move, 'name' | 'frames' | 'photoNote'> }) {
  const { t: text } = useI18n();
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
        aria-label={animated ? text.photoLabelAnimated(move.name) : text.photoLabel(move.name)}
      >
        {frames.map((src, i) => (
          <img key={src} src={src} alt="" className={i === frame % frames.length ? 'on' : ''} />
        ))}
      </button>
      <figcaption>
        <span>{move.photoNote ?? text.photoCaption}</span>
        {animated && (
          <button type="button" className="link" onClick={() => setPlaying((p) => !p)}>
            {playing ? text.stop : text.play}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function MoveDetail({ move, starter = false }: { move: Move; starter?: boolean }) {
  const { t } = useI18n();
  return (
    <>
      {move.setup && <p className="setup">{move.setup}</p>}
      {starter && (
        <p className="easier">
          <b>{t.easierFirst}</b>
          {move.easier}
          {t.sentenceEnd}
        </p>
      )}
      <ol className="cues">
        {move.cues.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <dl className="notes">
        <dt>{t.avoid}</dt>
        <dd>{move.avoid}</dd>
        {!starter && (
          <>
            <dt>{t.easier}</dt>
            <dd>{move.easier}</dd>
          </>
        )}
        <dt>{t.muscles}</dt>
        <dd>
          {t.musclesValue(move.muscles, t.groups[move.group])}
        </dd>
        <dt>{t.gear}</dt>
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

export function LangToggle({ children }: { children?: ReactNode }) {
  const { lang, toggle, t } = useI18n();
  return (
    <div className="topbar">
      {children}
      <button type="button" lang={lang === 'zh' ? 'en' : 'zh-Hant'} onClick={toggle}>
        {t.switchTo}
      </button>
    </div>
  );
}
