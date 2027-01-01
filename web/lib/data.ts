import seed from './data/sets.json';
import megaEvolution from './data/mega/mega-evolution.json';
import phantasmalFlames from './data/mega/phantasmal-flames.json';
import perfectOrder from './data/mega/perfect-order.json';
import chaosRising from './data/mega/chaos-rising.json';
import pitchBlack from './data/mega/pitch-black.json';
import deltaReign from './data/mega/delta-reign.json';
import scarletViolet from './data/sv/scarlet-violet.json';
import paldeaEvolved from './data/sv/paldea-evolved.json';
import obsidianFlames from './data/sv/obsidian-flames.json';
import scarletViolet151 from './data/sv/scarlet-violet-151.json';
import paradoxRift from './data/sv/paradox-rift.json';
import paldeanFates from './data/sv/paldean-fates.json';
import temporalForces from './data/sv/temporal-forces.json';
import twilightMasquerade from './data/sv/twilight-masquerade.json';
import shroudedFable from './data/sv/shrouded-fable.json';
import stellarCrown from './data/sv/stellar-crown.json';
import surgingSparks from './data/sv/surging-sparks.json';
import prismaticEvolutions from './data/sv/prismatic-evolutions.json';
import journeyTogether from './data/sv/journey-together.json';
import destinedRivals from './data/sv/destined-rivals.json';
import blackBolt from './data/sv/black-bolt.json';
import whiteFlare from './data/sv/white-flare.json';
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

const svSets = [
  scarletViolet, paldeaEvolved, obsidianFlames, scarletViolet151, paradoxRift, paldeanFates, temporalForces, twilightMasquerade, shroudedFable, stellarCrown, surgingSparks, prismaticEvolutions, journeyTogether, destinedRivals, blackBolt, whiteFlare,
].map((j) => (j as unknown as { set: SetT }).set);

const megaSets = [
  megaEvolution, phantasmalFlames, perfectOrder, chaosRising, pitchBlack, deltaReign,
].map((j) => (j as unknown as { set: SetT }).set);

/** All seeded sets, chronological by release date. */
export const SEED_SETS: SetT[] = [
  ...seedSets,
  ...(classicCollection ? [classicCollection] : []),
  ...svSets,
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
