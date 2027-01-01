import seed from './data/sets.json';
import megaEvolution from './data/mega/mega-evolution.json';
import phantasmalFlames from './data/mega/phantasmal-flames.json';
import perfectOrder from './data/mega/perfect-order.json';
import chaosRising from './data/mega/chaos-rising.json';
import pitchBlack from './data/mega/pitch-black.json';
import deltaReign from './data/mega/delta-reign.json';
import type { SetT } from './types';

const seedSets = (seed as unknown as { sets: SetT[] }).sets;
const celebration = seedSets.find((s) => s.id === '30th-celebration');

/**
 * 30th Celebration Classic Collection Pack: the 30 Classic Collection
 * cards from the 30th Celebration seed (same card ids/images — pulling
 * one here is the same card in the collection), sold as its own
 * 3-card pack. Pack art is Chase's exact booster image.
 */
const classicCollection: SetT | null = celebration
  ? {
      id: '30th-classic-collection',
      name: '30th Celebration Classic Collection',
      releaseDate: celebration.releaseDate,
      galleryUrl: celebration.galleryUrl,
      logo: null,
      symbol: null,
      packArt: '/classic-collection-pack.jpg',
      published: true,
      cards: celebration.cards.filter((c) => c.slotRarity === 'Classic Collection'),
    }
  : null;

const megaSets = [
  megaEvolution, phantasmalFlames, perfectOrder, chaosRising, pitchBlack, deltaReign,
].map((j) => (j as unknown as { set: SetT }).set);

/** All seeded sets, chronological by release date. */
export const SEED_SETS: SetT[] = [
  ...seedSets,
  ...(classicCollection ? [classicCollection] : []),
  ...megaSets,
].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.name.localeCompare(b.name));

export const SEED_SOURCE = (seed as unknown as { source: string }).source;

export function cardById(sets: SetT[], id: string) {
  for (const s of sets) {
    const c = s.cards.find((x) => x.id === id);
    if (c) return { card: c, set: s };
  }
  return null;
}
