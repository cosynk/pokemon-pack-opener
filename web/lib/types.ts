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
export interface PackConfig {
  setId: string;
  cardsPerPack: number;
  slots: SlotConfig[];
  allowDuplicatesInPack: boolean;
  oddsSource: string;
  oddsStatus: 'measured-estimate' | 'official' | 'unverified';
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
}

export const RARITY_ORDER = [
  'Common', 'Rare', 'Pikachu Rare', 'Double Rare', 'Illustration Rare',
  'Classic Collection', 'Special Illustration Rare', 'Futuristic Rare', 'RGB Rare', 'Basic Energy',
];

export const RARITY_TIER: Record<string, number> = {
  Common: 0, 'Basic Energy': 0, Rare: 1, 'Pikachu Rare': 1, 'Double Rare': 2,
  'Illustration Rare': 3, 'Classic Collection': 3, 'Special Illustration Rare': 4,
  'Futuristic Rare': 5, 'RGB Rare': 6,
};
