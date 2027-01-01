import type { CardT } from './types';

export const BASIC_ENERGY_TYPES = [
  'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal',
] as const;

const tcg = (productId: number) =>
  `https://tcgplayer-cdn.tcgplayer.com/product/${productId}_in_1000x1000.jpg`;

/**
 * Real Basic Energy card scans from TCGplayer's "MEE: Mega Evolution
 * Energies" group (TCGCSV group 24461, verified 2026-12-31 by product
 * name + Number + Rarity extendedData, every URL HEAD-checked 200):
 *
 * - 30th Celebration foil Energy (YOSHIROTTEN, "Futuristic Rare" on
 *   TCGplayer): Basic <Type> Energy - 009..016 (30th Celebration),
 *   products 713248-713255. Metal = 713255, the one Chase had already
 *   added via Admin — same product, confirming the series.
 * - Standard Mega Evolution Basic Energy (the Energy in Ascended
 *   Heroes packs): Basic <Type> Energy - 001..008, products
 *   656263-656270.
 */
const ENERGY_PRODUCT_IDS: Record<string, Record<string, number>> = {
  '30th-celebration': {
    Grass: 713248, Fire: 713249, Water: 713250, Lightning: 713251,
    Psychic: 713252, Fighting: 713253, Darkness: 713254, Metal: 713255,
  },
  // Standard Mega Evolution energy — Ascended Heroes and any future set.
  default: {
    Grass: 656263, Fire: 656264, Water: 656265, Lightning: 656266,
    Psychic: 656267, Fighting: 656268, Darkness: 656269, Metal: 656270,
  },
};

/** Verified real Basic Energy image for a set + type, or null. */
export function basicEnergyImage(setId: string, type: string): string | null {
  const map = ENERGY_PRODUCT_IDS[setId] ?? ENERGY_PRODUCT_IDS.default;
  const id = map[type];
  return id ? tcg(id) : null;
}

function energyTypeOf(card: CardT): string | null {
  if (card.types?.length && (BASIC_ENERGY_TYPES as readonly string[]).includes(card.types[0])) {
    return card.types[0];
  }
  const m = card.name.match(/^(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy$/);
  return m ? m[1] : null;
}

/**
 * Fill missing images on Basic Energy cards from the verified defaults.
 * Existing images (e.g. pasted in Admin) always win. Used by the catalog
 * merge so already-imported DB sets heal with no admin action.
 */
export function fillBasicEnergyImages(cards: CardT[], setId: string): CardT[] {
  return cards.map((card) => {
    if (card.slotRarity !== 'Basic Energy' || card.image) return card;
    const type = energyTypeOf(card);
    const image = type ? basicEnergyImage(setId, type) : null;
    return image ? { ...card, image, imageLow: card.imageLow ?? image } : card;
  });
}

/** The 8 standard Basic Energy cards with real verified images. */
export function basicEnergyCards(setId: string): CardT[] {
  return BASIC_ENERGY_TYPES.map((type) => {
    const image = basicEnergyImage(setId, type);
    return {
      id: `${setId}-energy-${type.toLowerCase()}`,
      localId: '',
      name: `${type} Energy`,
      rarity: 'Basic Energy',
      slotRarity: 'Basic Energy',
      category: 'Energy',
      types: [type],
      illustrator: setId === '30th-celebration' ? 'YOSHIROTTEN' : null,
      hp: null,
      stage: null,
      image,
      imageLow: image,
    };
  });
}

export function hasBasicEnergy(cards: CardT[]): boolean {
  return cards.some((c) => c.slotRarity === 'Basic Energy');
}

/**
 * Append the 8 Basic Energy cards when a set has none (most imports don't
 * include them, but pack configs have an Energy slot); fill images on
 * existing imageless Energy cards either way. Idempotent.
 */
export function ensureBasicEnergy(cards: CardT[], setId: string): { cards: CardT[]; added: boolean } {
  if (hasBasicEnergy(cards)) return { cards: fillBasicEnergyImages(cards, setId), added: false };
  const existing = new Set(cards.map((c) => c.id));
  const energy = basicEnergyCards(setId).filter((c) => !existing.has(c.id));
  return { cards: [...cards, ...energy], added: energy.length > 0 };
}
