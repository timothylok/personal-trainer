import { MOVE_AREAS, STRETCHES, type Area, type Stretch } from '../data/stretches';

const MIN = 4;
const MAX = 6;

/**
 * Picks stretches for the areas trained: repeatedly takes the one covering the most
 * remaining work, then adds the next most relevant until there are at least four.
 */
export function pickStretches(areas: Area[]): Stretch[] {
  const load = new Map<Area, number>();
  for (const a of areas) load.set(a, (load.get(a) ?? 0) + 1);
  if (load.size === 0) return [];

  const chosen = new Set<Stretch>();
  const open = new Map(load);
  const score = (s: Stretch, weights: Map<Area, number>) => s.areas.reduce((sum, a) => sum + (weights.get(a) ?? 0), 0);
  const best = (weights: Map<Area, number>) =>
    STRETCHES.filter((s) => !chosen.has(s)).reduce<Stretch | null>(
      (top, s) => (score(s, weights) > (top ? score(top, weights) : 0) ? s : top),
      null,
    );

  while (chosen.size < MAX) {
    const next = best(open) ?? (chosen.size < MIN ? best(load) : null);
    if (!next) break;
    chosen.add(next);
    for (const a of next.areas) open.delete(a);
  }
  // Present in list order (standing, kneeling, lying), not in the order picked.
  return STRETCHES.filter((s) => chosen.has(s));
}

export const stretchesAfter = (moveIds: number[]) => pickStretches(moveIds.flatMap((id) => MOVE_AREAS[id] ?? []));

/** Suggestions for days without the circuit. */
export const DAY_AREAS: Record<'cardio' | 'mobility', Area[]> = {
  cardio: ['hipFlexors', 'quads', 'hamstrings', 'glutes'],
  mobility: ['chest', 'shoulders', 'back', 'sides', 'hipFlexors', 'glutes'],
};
