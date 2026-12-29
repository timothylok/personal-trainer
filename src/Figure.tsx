/**
 * Hand-drawn demonstrations for moves that have no suitable photo.
 * Each figure is a set of joint positions per key pose; `t` (0 to 1) blends between them.
 */
export type FigureName = 'punch' | 'chop' | 'rotext' | 'circles';

type Point = [number, number];
type Pose = Record<string, Point>;

/** Arm circles loop continuously, so they are computed from `t` instead of blended between poses. */
const KEYS: Record<Exclude<FigureName, 'circles'>, Pose[]> = {
  // Side view, facing right. The near (punching) side is also the rear leg.
  punch: [
    {
      head: [139, 40], sNear: [126, 68], sFar: [155, 67], hip: [141, 112],
      eNear: [104, 92], hNear: [134, 82], eFar: [176, 90], hFar: [176, 66],
      kNear: [114, 148], aNear: [96, 180], tNear: [112, 183],
      kFar: [172, 145], aFar: [176, 181], tFar: [193, 183],
    },
    {
      head: [156, 42], sNear: [167, 70], sFar: [138, 68], hip: [148, 112],
      eNear: [198, 72], hNear: [232, 70], eFar: [128, 94], hFar: [150, 80],
      kNear: [128, 149], aNear: [102, 172], tNear: [113, 183],
      kFar: [175, 145], aFar: [176, 181], tFar: [193, 183],
    },
  ],
  // Front view, half-kneeling. The knee on the left of the screen is down.
  chop: [
    {
      head: [144, 42], sL: [128, 70], sR: [170, 66], hip: [150, 120],
      eL: [108, 96], eR: [144, 100], hand: [108, 118],
    },
    {
      head: [154, 42], sL: [131, 65], sR: [172, 69], hip: [150, 120],
      eL: [160, 74], eR: [200, 74], hand: [196, 44],
    },
  ],
  // Left: side view, head to the right. Right: seen from the head end.
  rotext: [
    {
      head: [166, 140], shoulder: [142, 143], eNear: [152, 152], hNear: [163, 144], eFar: [148, 150], hFar: [165, 142],
      chest: [250, 142], tilt: [0, 0],
    },
    {
      head: [163, 108], shoulder: [140, 119], eNear: [137, 134], hNear: [160, 112], eFar: [133, 130], hFar: [162, 110],
      chest: [250, 112], tilt: [0, 0],
    },
    {
      head: [163, 106], shoulder: [140, 118], eNear: [142, 142], hNear: [159, 113], eFar: [128, 90], hFar: [158, 101],
      chest: [250, 112], tilt: [38, 0],
    },
  ],
};

export function blend(frames: Pose[], t: number): Pose {
  const x = Math.min(Math.max(t, 0), 1) * (frames.length - 1);
  const i = Math.min(Math.floor(x), frames.length - 2);
  const f = x - i;
  return Object.fromEntries(
    Object.entries(frames[i]).map(([k, [ax, ay]]) => {
      const [bx, by] = frames[i + 1][k];
      return [k, [ax + (bx - ax) * f, ay + (by - ay) * f] as Point];
    }),
  );
}

const line = (...points: Point[]) => points.map((p) => p.join(',')).join(' ');
const Limb = ({ points, far = false, width = 11 }: { points: Point[]; far?: boolean; width?: number }) => (
  <polyline className={far ? 'limb far' : 'limb'} points={line(...points)} strokeWidth={width} />
);
const Dot = ({ at, r = 13 }: { at: Point; r?: number }) => <circle className="skin" cx={at[0]} cy={at[1]} r={r} />;

function Punch({ p }: { p: Pose }) {
  const neck: Point = [(p.sNear[0] + p.sFar[0]) / 2, (p.sNear[1] + p.sFar[1]) / 2];
  const anchor: Point = [14, 74];
  return (
    <>
      <path className="floor" d="M8 188H292M14 40V188" />
      <Limb points={[p.hip, p.kFar, p.aFar, p.tFar]} far />
      <Limb points={[p.sFar, p.eFar, p.hFar]} far width={9} />
      <Limb points={[p.hip, neck]} width={24} />
      <Limb points={[p.sNear, p.sFar]} width={14} />
      <Dot at={p.head} />
      <Limb points={[p.hip, p.kNear, p.aNear, p.tNear]} />
      <polyline className="band" points={line(anchor, p.hNear)} />
      <Limb points={[p.sNear, p.eNear, p.hNear]} width={10} />
      <Dot at={p.hNear} r={7} />
      <circle className="anchor" cx={anchor[0]} cy={anchor[1]} r="6" />
    </>
  );
}

function Chop({ p }: { p: Pose }) {
  const neck: Point = [(p.sL[0] + p.sR[0]) / 2, (p.sL[1] + p.sR[1]) / 2];
  const [hx, hy] = p.hand;
  return (
    <>
      <path className="floor" d="M30 188H270" />
      <path className="path" d="M96 108Q120 62 186 30m-13 1 13-1-5 12" />
      {/* Kneeling leg: thigh down to the knee, shin going back. */}
      <Limb points={[[138, 120], [133, 182], [80, 183], [72, 171]]} />
      {/* Front leg: thigh out to the side of the hip, shin upright. */}
      <Limb points={[[162, 120], [198, 128], [198, 182], [214, 184]]} />
      <Limb points={[[138, 120], [162, 120]]} width={16} />
      <Limb points={[p.hip, neck]} width={26} />
      <Limb points={[p.sL, p.sR]} width={15} />
      <Dot at={p.head} />
      <Limb points={[p.sL, p.eL, p.hand]} width={9} />
      <Limb points={[p.sR, p.eR, p.hand]} width={9} />
      <path className="bell-handle" d={`M${hx - 7} ${hy + 4}a7 8 0 0 1 14 0`} />
      <circle className="bell" cx={hx} cy={hy + 14} r="12" />
    </>
  );
}

function RotationalExtension({ p, labels }: { p: Pose; labels: [string, string] }) {
  const [cx, cy] = p.chest;
  const rad = (p.tilt[0] * Math.PI) / 180;
  // Points along and above the shoulder line, which rolls as the chest turns.
  const at = (along: number, up = 0): Point => [
    cx + along * Math.cos(rad) + up * Math.sin(rad),
    cy + along * Math.sin(rad) - up * Math.cos(rad),
  ];
  return (
    <>
      <path className="floor" d="M8 158H188M206 158H294M197 40V172" />
      <Limb points={[p.shoulder, p.eFar, p.hFar]} far width={9} />
      <Limb points={[[14, 152], [56, 150], [96, 146]]} />
      <Limb points={[[96, 146], p.shoulder]} width={22} />
      <Dot at={p.head} r={12} />
      <Limb points={[p.shoulder, p.eNear, p.hNear]} width={9} />
      {/* Head-on view: hands stay beside the ears. */}
      <Limb points={[at(-24), at(-44, -2), at(-13, 14)]} width={9} />
      <Limb points={[at(24), at(44, -2), at(13, 14)]} width={9} />
      <Limb points={[at(-24), at(24)]} width={17} />
      <Dot at={at(0, 17)} r={12} />
      <text x="96" y="185">{labels[0]}</text>
      <text x="250" y="185">{labels[1]}</text>
    </>
  );
}

/** Front view. The first half of the loop circles forward and the second back, each growing from small to large. */
function ArmCircles({ t }: { t: number }) {
  const back = t >= 0.5;
  const half = (t * 2) % 1;
  const r = 8 + 16 * half;
  const angle = (back ? -1 : 1) * half * 4 * 2 * Math.PI;
  const arm = (side: -1 | 1) => {
    const centre: Point = [150 + side * 92, 70];
    const hand: Point = [centre[0] + side * r * Math.cos(angle), centre[1] + r * Math.sin(angle)];
    return (
      <>
        <circle className="path" cx={centre[0]} cy={centre[1]} r={r} />
        <Limb points={[[150 + side * 20, 70], hand]} width={10} />
        <Dot at={hand} r={7} />
      </>
    );
  };
  return (
    <>
      <path className="floor" d="M60 188H240" />
      <Limb points={[[141, 122], [133, 183], [120, 185]]} />
      <Limb points={[[159, 122], [167, 183], [180, 185]]} />
      <Limb points={[[150, 118], [150, 72]]} width={28} />
      <Limb points={[[130, 70], [170, 70]]} width={15} />
      <Dot at={[150, 40]} />
      {arm(-1)}
      {arm(1)}
    </>
  );
}

export function Figure({ name, t, labels }: { name: FigureName; t: number; labels: [string, string] }) {
  const pose = name === 'circles' ? {} : blend(KEYS[name], t);
  return (
    <svg className="figure" viewBox="0 0 300 200" aria-hidden="true">
      {name === 'circles' && <ArmCircles t={t} />}
      {name === 'punch' && <Punch p={pose} />}
      {name === 'chop' && <Chop p={pose} />}
      {name === 'rotext' && <RotationalExtension p={pose} labels={labels} />}
    </svg>
  );
}
