import type { CardT } from './types';

export const BASIC_ENERGY_TYPES = [
  'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal',
] as const;

/**
 * The 8 standard Basic Energy cards, same shape as the 30th Celebration
 * energy entries. No image (typographic tile) — artwork is never faked;
 * an admin can paste a real image URL later in Manage Cards.
 */
export function basicEnergyCards(setId: string): CardT[] {
  return BASIC_ENERGY_TYPES.map((type) => ({
    id: `${setId}-energy-${type.toLowerCase()}`,
    localId: '',
    name: `${type} Energy`,
    rarity: 'Basic Energy',
    slotRarity: 'Basic Energy',
    category: 'Energy',
    types: [type],
    illustrator: null,
    hp: null,
    stage: null,
    image: null,
    imageLow: null,
  }));
}

export function hasBasicEnergy(cards: CardT[]): boolean {
  return cards.some((c) => c.slotRarity === 'Basic Energy');
}

/**
 * Append the 8 Basic Energy cards when a set has none (most imports don't
 * include them, but pack configs have an Energy slot). Idempotent.
 */
export function ensureBasicEnergy(cards: CardT[], setId: string): { cards: CardT[]; added: boolean } {
  if (hasBasicEnergy(cards)) return { cards, added: false };
  const existing = new Set(cards.map((c) => c.id));
  const energy = basicEnergyCards(setId).filter((c) => !existing.has(c.id));
  return { cards: [...cards, ...energy], added: energy.length > 0 };
}
