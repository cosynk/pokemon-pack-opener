import { eraOfSet, type CardT } from './types';

export const BASIC_ENERGY_TYPES = [
  'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal',
] as const;

const tcg = (productId: number) =>
  `https://tcgplayer-cdn.tcgplayer.com/product/${productId}_in_1000x1000.jpg`;

/**
 * Era-correct real Basic Energy card scans from TCGplayer (via TCGCSV,
 * verified by product name + extendedData, every URL HEAD-checked 200;
 * SWSH/SV designs also visually confirmed 2027-01-01):
 *
 * - Sword & Shield: unnumbered "<Type> Energy" in group 2585
 *   "SWSH01: Sword & Shield Base Set" (Card Type "Basic Energy",
 *   ©2020), products 208031-208038. Fairy Energy (209565) excluded —
 *   Fairy was discontinued after the base set; 8 types only.
 * - Scarlet & Violet: "Basic <Type> Energy - 001..008" in group 24382
 *   "SVE: Scarlet & Violet Energies", products 475425-475432.
 *   (151's Cosmos Holo variants, 517177-517184, are separate
 *   "Cosmos Energy" cards in the seed data and are untouched here.)
 * - Mega Evolution: "Basic <Type> Energy - 001..008" in group 24461
 *   "MEE: Mega Evolution Energies", products 656263-656270. This is
 *   also the fallback for sets whose era can't be determined.
 * - 30th Celebration foil Energy (YOSHIROTTEN): "Basic <Type> Energy
 *   - 009..016" in the same MEE group, products 713248-713255.
 *   Metal = 713255, the one Chase had already added via Admin — same
 *   product, confirming the series.
 */
const ENERGY_PRODUCT_IDS_BY_ERA: Record<string, Record<string, number>> = {
  'Sword & Shield': {
    Grass: 208034, Fire: 208033, Water: 208038, Lightning: 208035,
    Psychic: 208037, Fighting: 208032, Darkness: 208031, Metal: 208036,
  },
  'Scarlet & Violet': {
    Grass: 475425, Fire: 475426, Water: 475427, Lightning: 475428,
    Psychic: 475429, Fighting: 475430, Darkness: 475431, Metal: 475432,
  },
  'Mega Evolution': {
    Grass: 656263, Fire: 656264, Water: 656265, Lightning: 656266,
    Psychic: 656267, Fighting: 656268, Darkness: 656269, Metal: 656270,
  },
};

const THIRTIETH_FOIL_IDS: Record<string, number> = {
  Grass: 713248, Fire: 713249, Water: 713250, Lightning: 713251,
  Psychic: 713252, Fighting: 713253, Darkness: 713254, Metal: 713255,
};

/** Every known standard (non-foil) Basic Energy product id, all eras. */
const KNOWN_STANDARD_IDS = new Set(
  Object.values(ENERGY_PRODUCT_IDS_BY_ERA).flatMap((m) => Object.values(m)),
);

function productIdFromImage(image: string | null | undefined): number | null {
  const m = image?.match(/tcgplayer-cdn\.tcgplayer\.com\/product\/(\d+)_/);
  return m ? Number(m[1]) : null;
}

/**
 * Era for energy art: an explicit era wins, then the set-id registry /
 * release-date rules in eraOfSet. Unknown era falls back to Mega
 * Evolution art (the previous default).
 */
function resolveEra(setId: string, era?: string | null, releaseDate?: string | null): string {
  if (era && ENERGY_PRODUCT_IDS_BY_ERA[era]) return era;
  return eraOfSet({ id: setId, releaseDate: releaseDate ?? '', era: era ?? undefined });
}

/** Verified era-correct Basic Energy image for a set + type, or null. */
export function basicEnergyImage(
  setId: string,
  type: string,
  era?: string | null,
  releaseDate?: string | null,
): string | null {
  if (setId === '30th-celebration') {
    const id = THIRTIETH_FOIL_IDS[type];
    return id ? tcg(id) : null;
  }
  const map = ENERGY_PRODUCT_IDS_BY_ERA[resolveEra(setId, era, releaseDate)]
    ?? ENERGY_PRODUCT_IDS_BY_ERA['Mega Evolution'];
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
 * Fill missing images on Basic Energy cards from the era-correct
 * defaults, and heal cards still pointing at a known standard Energy
 * scan from the wrong era (e.g. Mega Evolution art persisted on a
 * Sword & Shield set before era-correct art existed). Custom/admin
 * images and the 30th foil scans always win. Used by the catalog
 * merge so already-imported DB sets heal with no admin action.
 */
export function fillBasicEnergyImages(
  cards: CardT[],
  setId: string,
  era?: string | null,
  releaseDate?: string | null,
): CardT[] {
  return cards.map((card) => {
    if (card.slotRarity !== 'Basic Energy') return card;
    const type = energyTypeOf(card);
    if (!type) return card;
    const image = basicEnergyImage(setId, type, era, releaseDate);
    if (!image || card.image === image) return card;
    const currentId = productIdFromImage(card.image);
    const wrongEraStandard = currentId !== null && KNOWN_STANDARD_IDS.has(currentId);
    if (card.image && !wrongEraStandard) return card;
    return { ...card, image, imageLow: image };
  });
}

/** The 8 standard Basic Energy cards with era-correct verified images. */
export function basicEnergyCards(
  setId: string,
  era?: string | null,
  releaseDate?: string | null,
): CardT[] {
  return BASIC_ENERGY_TYPES.map((type) => {
    const image = basicEnergyImage(setId, type, era, releaseDate);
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
 * include them, but pack configs have an Energy slot); fill/heal images
 * on existing Energy cards either way. Idempotent. Pass the set's era
 * (or release date) when known so imported sets get era-correct art.
 */
export function ensureBasicEnergy(
  cards: CardT[],
  setId: string,
  era?: string | null,
  releaseDate?: string | null,
): { cards: CardT[]; added: boolean } {
  if (hasBasicEnergy(cards)) {
    return { cards: fillBasicEnergyImages(cards, setId, era, releaseDate), added: false };
  }
  const existing = new Set(cards.map((c) => c.id));
  const energy = basicEnergyCards(setId, era, releaseDate).filter((c) => !existing.has(c.id));
  return { cards: [...cards, ...energy], added: energy.length > 0 };
}
