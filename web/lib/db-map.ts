import type { CardT, SetT } from './types';

/**
 * Pure Supabase row -> app type mapping (cards/sets tables use snake_case;
 * see supabase/schema.sql and app/api/admin/sets| cards persist code).
 * Kept dependency-free so it can be unit-tested outside Next/Supabase.
 */
export type DbRow = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

export function cardRowToCard(row: DbRow): CardT {
  return {
    id: String(row.id),
    localId: str(row.local_id) ?? '',
    name: str(row.name) ?? 'Unknown',
    rarity: str(row.rarity),
    slotRarity: str(row.slot_rarity) ?? str(row.rarity) ?? 'Unknown',
    category: str(row.category),
    types: Array.isArray(row.types) ? row.types.filter((t): t is string => typeof t === 'string') : [],
    illustrator: str(row.illustrator),
    hp: typeof row.hp === 'number' ? row.hp : null,
    stage: str(row.stage),
    image: str(row.image),
    imageLow: str(row.image_low),
  };
}

export function setRowToSet(row: DbRow, cards: CardT[]): SetT {
  return {
    id: String(row.id),
    name: str(row.name) ?? String(row.id),
    releaseDate: str(row.release_date) ?? '',
    galleryUrl: str(row.gallery_url) ?? '',
    logo: str(row.logo),
    symbol: str(row.symbol),
    packArt: str(row.pack_art) ?? '/pack-art.jpg',
    published: Boolean(row.published),
    cards,
  };
}
