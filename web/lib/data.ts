import seed from './data/sets.json';
import type { SetT } from './types';

export const SEED_SETS = (seed as unknown as { sets: SetT[] }).sets;
export const SEED_SOURCE = (seed as unknown as { source: string }).source;

export function cardById(sets: SetT[], id: string) {
  for (const s of sets) {
    const c = s.cards.find((x) => x.id === id);
    if (c) return { card: c, set: s };
  }
  return null;
}
