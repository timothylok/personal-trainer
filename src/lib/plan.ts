import { COOLDOWN, MOVES, WARMUP, type Drill, type Move } from '../data/exercises';

export type Level = 'starter' | 'build' | 'full';
export type Effort = 'easy' | 'ok' | 'hard';
export type DayType = 'circuit' | 'cardio' | 'mobility' | 'rest';

export const LEVELS: Record<Level, { label: string; summary: string; moveIds: number[]; rounds: number }> = {
  starter: { label: '入門', summary: '9 個動作、1 輪、次數減量', moveIds: [1, 2, 4, 5, 6, 8, 9, 15, 17], rounds: 1 },
  build: { label: '標準', summary: '17 個動作、1 輪', moveIds: MOVES.map((m) => m.id), rounds: 1 },
  full: { label: '完整', summary: '17 個動作、2 輪，輪間休息 2 分鐘', moveIds: MOVES.map((m) => m.id), rounds: 2 },
};

export const ROUND_REST_SECONDS = 120;

export type Step =
  | { kind: 'warmup' | 'cooldown'; drill: Drill }
  | { kind: 'move'; move: Move; round: number; dose: string; position: number; count: number }
  | { kind: 'rest'; seconds: number; nextRound: number };

export function movesFor(level: Level): Move[] {
  return LEVELS[level].moveIds.map((id) => MOVES.find((m) => m.id === id)!);
}

export function buildSteps(level: Level): Step[] {
  const { rounds } = LEVELS[level];
  const moves = movesFor(level);
  const steps: Step[] = WARMUP.map((drill) => ({ kind: 'warmup', drill }));
  for (let round = 1; round <= rounds; round++) {
    moves.forEach((move, i) => {
      steps.push({
        kind: 'move',
        move,
        round,
        dose: level === 'starter' ? move.starterDose : move.dose,
        position: i + 1,
        count: moves.length,
      });
    });
    // The routine rests between rounds; after the last one the cool-down takes over.
    if (round < rounds) steps.push({ kind: 'rest', seconds: ROUND_REST_SECONDS, nextRound: round + 1 });
  }
  return steps.concat(COOLDOWN.map((drill) => ({ kind: 'cooldown', drill })));
}

export function estimateMinutes(level: Level): number {
  const seconds = buildSteps(level).reduce((sum, s) => {
    if (s.kind === 'rest') return sum + s.seconds;
    if (s.kind === 'move') return sum + (s.move.perSide ? 75 : 50);
    return sum + s.drill.seconds;
  }, 0);
  return Math.round(seconds / 60);
}

export interface DayPlan {
  type: DayType;
  title: string;
  why: string;
  tasks: string[];
}

const CIRCUIT: DayPlan = {
  type: 'circuit',
  title: '全身循環訓練',
  why: '肌力、核心與心肺一次練到。',
  tasks: [],
};
const CARDIO: DayPlan = {
  type: 'cardio',
  title: '有氧耐力',
  why: '能邊做邊講完整句子的強度，養耐力也幫助恢復。',
  tasks: ['快走、慢跑、單車或游泳 30 分鐘', '前後各留 3 分鐘放慢速度'],
};
const MOBILITY: DayPlan = {
  type: 'mobility',
  title: '活動度與恢復',
  why: '讓關節保持活動範圍，隔天練得更好。',
  tasks: ['髖、胸椎、肩膀繞環各 2 分鐘', '深蹲停留與懸吊（或扶門框伸展）共 5 分鐘', '輕鬆散步 10 分鐘'],
};
const OUTDOOR: DayPlan = {
  type: 'cardio',
  title: '戶外活動日',
  why: '把體能用在喜歡的事情上。',
  tasks: ['健行、球類、游泳或騎車 30–60 分鐘', '挑你真正想做的那一項'],
};
const REST: DayPlan = {
  type: 'rest',
  title: '休息日',
  why: '身體在休息時變強。想動就散步，不動也算完成計畫。',
  tasks: ['睡滿 7 小時以上', '想動的話，散步 15 分鐘'],
};

/** Indexed by Date#getDay(): Sunday first. */
export const WEEK: DayPlan[] = [REST, CIRCUIT, CARDIO, CIRCUIT, MOBILITY, CIRCUIT, OUTDOOR];

export interface Entry {
  date: string;
  type: DayType;
  level?: Level;
  minutes?: number;
  effort?: Effort;
}

/** Local calendar date; toISOString() would shift days in UTC+ time zones. */
export function dateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Monday-to-Sunday dates of the week containing `today`. */
export function weekDates(today: Date): Date[] {
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * Days trained in a row. Scheduled rest days neither add to nor break the run,
 * and today not being done yet does not break it either.
 */
export function streak(history: Entry[], today: Date): number {
  const done = new Set(history.map((e) => e.date));
  let count = 0;
  for (let i = 0; i < 3650; i++) {
    const day = addDays(today, -i);
    if (done.has(dateKey(day))) count++;
    else if (i > 0 && WEEK[day.getDay()].type !== 'rest') break;
  }
  return count;
}

/** Trainer's advice from the most recent circuit efforts at the current level. */
export function advice(history: Entry[], level: Level): { text: string; next?: Level } | null {
  const recent = history.filter((e) => e.type === 'circuit' && e.level === level && e.effort).slice(-2);
  const last = recent.at(-1);
  if (!last) return null;
  if (last.effort === 'hard') {
    if (level === 'starter') return { text: '上次偏吃力。用較輕的重量和彈力帶，每個動作都可以改做簡易版。' };
    return { text: '上次偏吃力。今天降一級，把動作做標準。', next: level === 'full' ? 'build' : 'starter' };
  }
  if (recent.length === 2 && recent.every((e) => e.effort === 'easy')) {
    if (level === 'full') return { text: '連兩次輕鬆。換重一點的壺鈴或彈力帶。' };
    return { text: '連兩次輕鬆，可以升一級了。', next: level === 'starter' ? 'build' : 'full' };
  }
  return null;
}
