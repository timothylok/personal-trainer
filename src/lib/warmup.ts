import { MOVE_AREAS, type Area } from '../data/stretches';
import { ACTIVATE, RAISE, RELEASE, type Phase, type WarmupDrill } from '../data/warmup';

const PER_PHASE = 3;

/** The three drills covering most of the day's work, kept in list order (floor before standing). */
export function pickDrills(list: WarmupDrill[], areas: Area[]): WarmupDrill[] {
  const load = new Map<Area, number>();
  for (const a of areas) load.set(a, (load.get(a) ?? 0) + 1);
  const chosen = new Set<WarmupDrill>();
  while (chosen.size < Math.min(PER_PHASE, list.length)) {
    const score = (d: WarmupDrill) => (d.areas ?? []).reduce((sum, a) => sum + (load.get(a) ?? 0), 0);
    const next = list.filter((d) => !chosen.has(d)).reduce((top, d) => (score(d) > score(top) ? d : top));
    chosen.add(next);
    // Covered areas count for nothing in the next pick.
    for (const a of next.areas ?? []) load.delete(a);
  }
  return list.filter((d) => chosen.has(d));
}

/** Release (only with a foam roller), activate, then raise the heart rate. */
export function warmupFor(moveIds: number[], roller = false): { phase: Phase; drill: WarmupDrill }[] {
  const areas = moveIds.flatMap((id) => MOVE_AREAS[id] ?? []);
  const phase = (name: Phase, drills: WarmupDrill[]) => drills.map((drill) => ({ phase: name, drill }));
  return [
    ...(roller ? phase('release', pickDrills(RELEASE, areas)) : []),
    ...phase('activate', pickDrills(ACTIVATE, areas)),
    ...phase('raise', RAISE),
  ];
}
