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
import swordShield from './data/swsh/sword-shield.json';
import rebelClash from './data/swsh/rebel-clash.json';
import darknessAblaze from './data/swsh/darkness-ablaze.json';
import championsPath from './data/swsh/champions-path.json';
import vividVoltage from './data/swsh/vivid-voltage.json';
import shiningFates from './data/swsh/shining-fates.json';
import battleStyles from './data/swsh/battle-styles.json';
import chillingReign from './data/swsh/chilling-reign.json';
import evolvingSkies from './data/swsh/evolving-skies.json';
import celebrations from './data/swsh/celebrations.json';
import fusionStrike from './data/swsh/fusion-strike.json';
import brilliantStars from './data/swsh/brilliant-stars.json';
import astralRadiance from './data/swsh/astral-radiance.json';
import pokemonGo from './data/swsh/pokemon-go.json';
import lostOrigin from './data/swsh/lost-origin.json';
import silverTempest from './data/swsh/silver-tempest.json';
import crownZenith from './data/swsh/crown-zenith.json';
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

const swshSets = [
  swordShield, rebelClash, darknessAblaze, championsPath, vividVoltage, shiningFates, battleStyles, chillingReign, evolvingSkies, celebrations, fusionStrike, brilliantStars, astralRadiance, pokemonGo, lostOrigin, silverTempest, crownZenith,
].map((j) => ({ ...(j as unknown as { set: SetT }).set, era: 'Sword & Shield' }));

const svSets = [
  scarletViolet, paldeaEvolved, obsidianFlames, scarletViolet151, paradoxRift, paldeanFates, temporalForces, twilightMasquerade, shroudedFable, stellarCrown, surgingSparks, prismaticEvolutions, journeyTogether, destinedRivals, blackBolt, whiteFlare,
].map((j) => ({ ...(j as unknown as { set: SetT }).set, era: 'Scarlet & Violet' }));

const megaSets = [
  megaEvolution, phantasmalFlames, perfectOrder, chaosRising, pitchBlack, deltaReign,
].map((j) => ({ ...(j as unknown as { set: SetT }).set, era: 'Mega Evolution' }));

/** All seeded sets, chronological by release date. */
export const SEED_SETS: SetT[] = [
  ...seedSets.map((s) => ({ ...s, era: s.era ?? '30th Celebration' })),
  ...(classicCollection ? [{ ...classicCollection, era: '30th Celebration' }] : []),
  ...swshSets,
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
