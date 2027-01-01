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
];

export const RARITY_TIER: Record<string, number> = {
  Common: 0, Uncommon: 0, 'Basic Energy': 0, Rare: 1, 'Pikachu Rare': 1,
  'Poké Ball Pattern': 2, 'Shiny Rare': 2, 'Double Rare': 2, 'Cosmos Energy': 2,
  'ACE SPEC Rare': 3, 'Master Ball Pattern': 3, 'Shiny Ultra Rare': 3,
  'Illustration Rare': 3, 'Ultra Rare': 3, 'Classic Collection': 3,
  'Mega Attack Rare': 4, 'Special Illustration Rare': 4,
  'Hyper Rare': 5, 'Futuristic Rare': 5, 'Mega Hyper Rare': 6,
  'Black White Rare': 6, 'RGB Rare': 6,
};
