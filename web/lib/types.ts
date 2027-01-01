export interface CardT {
  id: string;
  localId: string;
  name: string;
  rarity: string | null;
  slotRarity: string;
  category: string | null;
  types: string[];
  illustrator: string | null;
  hp: number | null;
  stage: string | null;
  image: string | null;
  imageLow: string | null;
}

export interface SetT {
  id: string;
  tcgdexId?: string;
  name: string;
  /** Era name (see ERA_ORDER). Optional: derived by eraOfSet when absent. */
  era?: string;
  releaseDate: string;
  galleryUrl: string;
  logo: string | null;
  symbol: string | null;
  packArt: string;
  published: boolean;
  cards: CardT[];
}

export interface SlotOutcome { rarity: string; weight: number }
export interface SlotConfig {
  name: string;
  count: number;
  outcomes: SlotOutcome[]; // weights are percentages, must sum to 100
}
export interface GodPackConfig {
  /** Percent chance per pack, e.g. 0.0833 ≈ 1 in 1,200. 0 = disabled. */
  chancePercent: number;
  /** Cards dealt instead of the normal slots, in order. */
  composition: { rarity: string; count: number }[];
  /**
   * Optional matched card groups (e.g. 151 starter lines, Prismatic
   * Eeveelution god pack): one group is picked at random and its exact
   * cards fill the composition slots of their rarities; remaining
   * composition cards are sampled normally, excluding group cards.
   */
  groups?: string[][];
}
export interface PackConfig {
  setId: string;
  cardsPerPack: number;
  slots: SlotConfig[];
  allowDuplicatesInPack: boolean;
  oddsSource: string;
  oddsStatus: 'measured-estimate' | 'official' | 'unverified';
  godPack?: GodPackConfig;
  /** Additional god/demigod tiers rolled after godPack (e.g. Prismatic demigod). */
  godPacks?: GodPackConfig[];
}

export interface Opening {
  id: string;
  setId: string;
  openedAt: string;
  cardIds: string[];
}

export interface Prefs {
  sound: boolean;
  animationSpeed: 'normal' | 'fast' | 'reduced';
  /** Hit stack: stack only shows the last three non-Energy slots. */
  hitStack: boolean;
}

/**
 * Landscape-printed cards: BREAK (XY era) and LEGEND (HGSS era) cards are
 * printed sideways — the physical card is landscape (88x63) and scans are
 * landscape files with upright text (verified 2026-12-31: TCGplayer
 * 920x660 for Greninja BREAK + both Darkrai & Cresselia LEGEND halves).
 * They must render in an 88/63 frame, NOT rotated and NOT squeezed into
 * the portrait 63/88 frame. Detection is by name/stage pattern so future
 * sets (e.g. Scarlet & Violet era reprints) work without data changes;
 * add patterns here if new landscape mechanics appear.
 */
const LANDSCAPE_PATTERNS = [/\bBREAK\b/, /\bLEGEND\b/];
export function isLandscapeCard(card: Pick<CardT, 'name' | 'stage'>): boolean {
  return LANDSCAPE_PATTERNS.some((p) => p.test(card.name))
    || card.stage === 'BREAK' || card.stage === 'LEGEND';
}
/** CSS aspect-ratio for a card's frame. */
export function cardAspectRatio(card: Pick<CardT, 'name' | 'stage'>): string {
  return isLandscapeCard(card) ? '88 / 63' : '63 / 88';
}
/** Real-card corner radius (~4.8% of the short edge), axes swapped for landscape. */
export function cardBorderRadius(card: Pick<CardT, 'name' | 'stage'>): string {
  return isLandscapeCard(card) ? '3.4% / 4.8%' : '4.8% / 3.4%';
}

export const RARITY_ORDER = [
  'Common', 'Uncommon', 'Rare', 'Pikachu Rare', 'Poké Ball Pattern', 'Shiny Rare',
  'Double Rare', 'ACE SPEC Rare', 'Master Ball Pattern', 'Shiny Ultra Rare',
  'Illustration Rare', 'Ultra Rare', 'Classic Collection', 'Mega Attack Rare',
  'Special Illustration Rare', 'Hyper Rare', 'Futuristic Rare', 'Mega Hyper Rare',
  'Black White Rare', 'RGB Rare', 'Cosmos Energy', 'Basic Energy',
  // Sword & Shield era
  'Holo Rare', 'Peelable Ditto', 'Amazing Rare', 'Radiant Rare',
  'Trainer Gallery', 'Galarian Gallery', 'Pokémon V', 'Shiny V',
  'VMAX', 'VSTAR', 'Full Art', 'Texture Energy', 'Shiny VMAX',
  'Alternate Art', 'Rainbow Rare', 'Alternate Art VMAX', 'Secret Rare',
  'Shiny Secret Rare',
];

export const RARITY_TIER: Record<string, number> = {
  Common: 0, Uncommon: 0, 'Basic Energy': 0, Rare: 1, 'Pikachu Rare': 1,
  'Poké Ball Pattern': 2, 'Shiny Rare': 2, 'Double Rare': 2, 'Cosmos Energy': 2,
  'ACE SPEC Rare': 3, 'Master Ball Pattern': 3, 'Shiny Ultra Rare': 3,
  'Illustration Rare': 3, 'Ultra Rare': 3, 'Classic Collection': 3,
  'Mega Attack Rare': 4, 'Special Illustration Rare': 4,
  'Hyper Rare': 5, 'Futuristic Rare': 5, 'Mega Hyper Rare': 6,
  'Black White Rare': 6, 'RGB Rare': 6,
  // Sword & Shield era
  'Holo Rare': 1, 'Peelable Ditto': 2, 'Amazing Rare': 2,
  'Radiant Rare': 2, 'Trainer Gallery': 2, 'Galarian Gallery': 2,
  'Pokémon V': 2, 'Shiny V': 3, VMAX: 3, VSTAR: 3, 'Full Art': 3,
  'Texture Energy': 3, 'Shiny VMAX': 4, 'Alternate Art': 4,
  'Rainbow Rare': 4, 'Alternate Art VMAX': 5, 'Secret Rare': 5,
  'Shiny Secret Rare': 5,
};

/**
 * Eras, in chronological order. 'Other' is the fallback for sets that
 * don't belong to (or can't be placed in) a known era, and always
 * sorts last. A set may carry an explicit `era` (e.g. set in Admin);
 * otherwise eraOfSet derives it from the known set-id registry below,
 * then from the release date. Keep the registry in sync when seeding
 * new sets — ids not listed here still classify by date.
 */
export const ERA_ORDER = [
  'Sword & Shield',
  'Scarlet & Violet',
  'Mega Evolution',
  '30th Celebration',
  'Other',
] as const;
export type EraName = (typeof ERA_ORDER)[number];
/** Alias for ERA_ORDER. */
export const ERAS = ERA_ORDER;

const ERA_SET_IDS: Record<string, readonly string[]> = {
  'Sword & Shield': [
    'sword-shield', 'rebel-clash', 'darkness-ablaze', 'champions-path',
    'vivid-voltage', 'shining-fates', 'battle-styles', 'chilling-reign',
    'evolving-skies', 'celebrations', 'fusion-strike', 'brilliant-stars',
    'astral-radiance', 'pokemon-go', 'lost-origin', 'silver-tempest',
    'crown-zenith',
  ],
  'Scarlet & Violet': [
    'scarlet-violet', 'paldea-evolved', 'obsidian-flames',
    'scarlet-violet-151', 'paradox-rift', 'paldean-fates',
    'temporal-forces', 'twilight-masquerade', 'shrouded-fable',
    'stellar-crown', 'surging-sparks', 'prismatic-evolutions',
    'journey-together', 'destined-rivals', 'black-bolt', 'white-flare',
  ],
  'Mega Evolution': [
    'mega-evolution', 'phantasmal-flames', 'ascended-heroes',
    'perfect-order', 'chaos-rising', 'pitch-black', 'delta-reign',
  ],
  '30th Celebration': ['30th-celebration', '30th-classic-collection'],
};

const ERA_BY_SET_ID: Record<string, string> = Object.fromEntries(
  Object.entries(ERA_SET_IDS).flatMap(([era, ids]) => ids.map((id) => [id, era])),
);

/**
 * Era for a set: explicit `era` field first, then the known set-id
 * registry / id prefixes, then release date. Date cutoffs follow the
 * real era boundaries — Sword & Shield ran 2020–Jan 2023 (Crown
 * Zenith), Scarlet & Violet Mar 2023–Jul 2025 (Black Bolt / White
 * Flare), Mega Evolution from Sep 2025. From Sep 2026 the 30th
 * Celebration and Mega Evolution eras overlap (e.g. Delta Reign,
 * Nov 2026), so an unknown set dated then can't be placed by date
 * alone and lands in 'Other' until given an explicit era or a
 * registry entry. Pre-2020 and unparseable dates are 'Other' too.
 */
export function eraOfSet(set: Pick<SetT, 'id' | 'releaseDate'> & { era?: string }): string {
  // Defensive: DB/local sets may carry missing or non-string fields.
  const explicit = typeof set?.era === 'string' ? set.era.trim() : '';
  if (explicit) return explicit;
  const id = typeof set?.id === 'string' ? set.id : '';
  const known = ERA_BY_SET_ID[id];
  if (known) return known;
  if (id.startsWith('30th-')) return '30th Celebration';
  if (id.startsWith('mega-')) return 'Mega Evolution';
  const date = typeof set?.releaseDate === 'string' ? set.releaseDate.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Other';
  if (date >= '2020-01-01' && date < '2023-03-01') return 'Sword & Shield';
  if (date >= '2023-03-01' && date < '2025-09-01') return 'Scarlet & Violet';
  if (date >= '2025-09-01' && date < '2026-09-01') return 'Mega Evolution';
  return 'Other';
}

/** Chronological set order: release date, then name for same-day sets. */
export function compareSetsChronological(
  a: Pick<SetT, 'name' | 'releaseDate'>,
  b: Pick<SetT, 'name' | 'releaseDate'>,
): number {
  return (a.releaseDate ?? '').localeCompare(b.releaseDate ?? '')
    || (a.name ?? '').localeCompare(b.name ?? '');
}

/** Sorted copy of `sets`, chronological. */
export function sortSetsChronological<T extends Pick<SetT, 'name' | 'releaseDate'>>(sets: T[]): T[] {
  return [...sets].sort(compareSetsChronological);
}

export interface EraGroup<T> { era: string; sets: T[] }

/**
 * Sets grouped by era: ERA_ORDER first (only eras that have sets),
 * then any explicit custom eras in first-seen order, then 'Other'
 * last. Sets within each era are chronological.
 */
export function groupSetsByEra<T extends Pick<SetT, 'id' | 'name' | 'releaseDate'> & { era?: string }>(
  sets: T[],
): EraGroup<T>[] {
  const byEra = new Map<string, T[]>();
  for (const set of sets) {
    const era = eraOfSet(set);
    const list = byEra.get(era);
    if (list) list.push(set);
    else byEra.set(era, [set]);
  }
  const known = ERA_ORDER.filter((era) => era !== 'Other' && byEra.has(era));
  const custom = Array.from(byEra.keys()).filter(
    (era) => !(ERA_ORDER as readonly string[]).includes(era),
  );
  const order = [...known, ...custom, ...(byEra.has('Other') ? ['Other'] : [])];
  return order.map((era) => ({ era, sets: sortSetsChronological(byEra.get(era)!) }));
}
