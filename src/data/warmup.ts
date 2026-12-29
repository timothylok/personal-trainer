import type { Area } from './stretches';

/** The three warm-up phases, in the order they are done. */
export type Phase = 'release' | 'activate' | 'raise';

export interface WarmupDrill {
  name: string;
  how: string;
  en: { name: string; how: string };
  /** Total time; two-sided drills split it in half. */
  seconds: number;
  perSide?: boolean;
  /** Muscles worked, used to match the drill to the day's moves. */
  areas?: Area[];
  /** free-exercise-db photos, in movement order. */
  frames?: string[];
  /** A drawing, for movements the photos cannot show. */
  figure?: 'circles';
}

/** Phase 1, optional: foam rolling. All on the floor; none on the neck or lower back. */
export const RELEASE: WarmupDrill[] = [
  {
    name: '滾筒放鬆上背', how: '滾筒橫放在肩胛骨下方，雙手抱胸，臀部抬起慢慢滾。只滾上背，不要滾到脖子和下背。',
    en: { name: 'Roll your upper back', how: 'Lie with the roller across your shoulder blades, hug your chest, lift your hips and roll slowly. Upper back only, never the neck or lower back.' },
    seconds: 60, areas: ['back', 'shoulders'], frames: ['Rhomboids-SMR-0', 'Rhomboids-SMR-1'],
  },
  {
    name: '滾筒放鬆背側', how: '側躺，滾筒放在腋下後方，慢慢滾過背部外側。',
    en: { name: 'Roll the side of your back', how: 'Lie on your side with the roller just behind your armpit and roll slowly along the outer back.' },
    seconds: 60, perSide: true, areas: ['back', 'sides'], frames: ['Latissimus_Dorsi-SMR-0', 'Latissimus_Dorsi-SMR-1'],
  },
  {
    name: '滾筒放鬆臀部', how: '坐在滾筒上，一腳踝放在另一腿膝上，身體倒向翹腳那側慢慢滾。',
    en: { name: 'Roll your glutes', how: 'Sit on the roller, rest one ankle on the other knee, lean towards that side and roll slowly.' },
    seconds: 60, perSide: true, areas: ['glutes', 'lowerBack'], frames: ['Piriformis-SMR-0', 'Piriformis-SMR-1'],
  },
  {
    name: '滾筒放鬆大腿前側', how: '趴著，滾筒放在大腿下方，用手撐住身體，從髖部下方滾到膝蓋上方。',
    en: { name: 'Roll the front of your thighs', how: 'Face down with the roller under your thighs, propped on your hands. Roll from below the hips to above the knees.' },
    seconds: 60, areas: ['quads', 'hipFlexors'], frames: ['Quadriceps-SMR-0', 'Quadriceps-SMR-1'],
  },
  {
    name: '滾筒放鬆大腿後側', how: '坐著，滾筒放在大腿後側，雙手撐地抬起臀部，慢慢來回滾。',
    en: { name: 'Roll the back of your thighs', how: 'Sit with the roller under the back of your thighs, lift your hips on your hands and roll slowly back and forth.' },
    seconds: 60, areas: ['hamstrings'], frames: ['Hamstring-SMR-0', 'Hamstring-SMR-1'],
  },
];

/** Phase 2: floor drills first, standing last, so the rest of the warm-up is on your feet. */
export const ACTIVATE: WarmupDrill[] = [
  {
    name: '臀橋', how: '仰躺屈膝，腳跟踩地抬起臀部，在最高點夾緊臀部 1 秒再放下。',
    en: { name: 'Glute bridge', how: 'On your back with knees bent, press through your heels, squeeze your glutes for 1 second at the top, then lower.' },
    seconds: 45, areas: ['glutes', 'hamstrings'], frames: ['Butt_Lift_Bridge-0', 'Butt_Lift_Bridge-1'],
  },
  {
    name: '鳥狗式', how: '四足跪姿，對側手腳伸直再收回，左右輪流，骨盆不要晃。',
    en: { name: 'Bird dog', how: 'On all fours, extend the opposite arm and leg, return and switch. Keep your hips level.' },
    seconds: 45, areas: ['lowerBack', 'glutes'],
  },
  {
    name: '側棒式', how: '手肘在肩膀正下方，抬起臀部成一直線。太難就屈膝，用膝蓋撐地。',
    en: { name: 'Side plank', how: 'Elbow under your shoulder, lift your hips into a straight line. Too hard? Bend your knees and rest on them.' },
    seconds: 40, perSide: true, areas: ['sides', 'shoulders'], frames: ['Side_Bridge-1'],
  },
  {
    name: '彈力帶拉開', how: '雙手在胸前握住輕的彈力帶，手臂伸直往兩側拉開，夾一下肩胛骨。',
    en: { name: 'Band pull-apart', how: 'Hold a light band in front of your chest, pull it apart with straight arms and squeeze your shoulder blades.' },
    seconds: 45, areas: ['back', 'shoulders'], frames: ['Band_Pull_Apart-0', 'Band_Pull_Apart-1'],
  },
];

/** Phase 3: five minutes, building from easy to brisk. The same for every circuit. */
export const RAISE: WarmupDrill[] = [
  {
    name: '原地踏步或快走', how: '手臂自然擺動，讓身體熱起來。',
    en: { name: 'March or brisk walk', how: 'Swing your arms naturally and warm up.' }, seconds: 90,
  },
  {
    name: '手臂繞圈', how: '向前、向後各半，幅度由小到大。',
    en: { name: 'Arm circles', how: 'Half forward, half back, small to large.' }, seconds: 45, figure: 'circles',
  },
  {
    name: '髖關節繞圈', how: '雙手插腰，兩個方向都做。',
    en: { name: 'Hip circles', how: 'Hands on hips, both directions.' }, seconds: 45,
  },
  {
    name: '徒手深蹲', how: '慢下快起，蹲到舒服的深度。',
    en: { name: 'Bodyweight squat', how: 'Slow down, quick up, to a comfortable depth.' }, seconds: 60, frames: ['Bodyweight_Squat-0', 'Bodyweight_Squat-1'],
  },
  {
    name: '開合跳', how: '雙腳跳開、手舉過頭，再跳回來。不想跳就左右腳輪流往外踏。',
    en: { name: 'Jumping jacks', how: 'Jump your feet apart as your arms go overhead, then jump back. For no impact, step out one foot at a time.' }, seconds: 60,
  },
];
