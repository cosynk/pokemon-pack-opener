import { fillBasicEnergyImages } from './basic-energy';
import { eraOfSet, type CardT, type SetT } from './types';

/**
 * Catalog merge that can never shrink a set.
 *
 * The DB catalog may be partial for a set that also ships as seed data
 * (e.g. 30th Celebration: only admin-edited cards were ever persisted to
 * Supabase, so the DB row holds 2 cards while the seed holds all 199).
 * Treating the server set as wholesale-authoritative replaced the full
 * seed catalog with those 2 cards, emptying most rarity pools so packs
 * dealt ~no cards.
 *
 * Merge rule, per set id present in any source:
 * - Cards are unioned by card id across seed + local + server. On
 *   conflict the server version wins, then local, then seed — so admin
 *   edits persisted to the DB (e.g. a pasted image URL) apply, while
 *   seed/local cards the server lacks fill the gaps.
 * - Set metadata comes from the server when present, falling back to
 *   local/seed for empty fields.
 *
 * Tradeoff: a card deleted in Admin resurrects if seed/local still has
 * it. Accepted — an undeletable card beats empty packs.
 */
export function mergeCatalogSets(
  serverSets: SetT[],
  localSets: SetT[],
  seedSets: SetT[],
  opts: { includeSeedOnlySets?: boolean } = {},
): SetT[] {
  const includeSeedOnly = opts.includeSeedOnlySets ?? true;
  const byId = (sets: SetT[]) => new Map(sets.map((s) => [s.id, s]));
  const server = byId(serverSets);
  const local = byId(localSets);
  const seed = byId(seedSets);

  const ids: string[] = [];
  for (const s of serverSets) if (!ids.includes(s.id)) ids.push(s.id);
  for (const s of localSets) if (!ids.includes(s.id)) ids.push(s.id);
  if (includeSeedOnly) {
    for (const s of seedSets) if (!ids.includes(s.id)) ids.push(s.id);
  }

  // Chronological by release date so the pack carousel / set lists read
  // in era order regardless of which source a set came from.
  return ids
    .map((id) => mergeOneSet(server.get(id), local.get(id), seed.get(id)))
    .sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999')
      || (a.name || a.id || '').localeCompare(b.name || b.id || ''));
}

function mergeOneSet(server?: SetT, local?: SetT, seed?: SetT): SetT {
  // Union cards by id. Position = first seen (seed order first, so the
  // printed set order survives); content priority seed < local < server.
  const order: string[] = [];
  const cards = new Map<string, CardT>();
  for (const source of [seed, local, server]) {
    for (const card of Array.isArray(source?.cards) ? source.cards : []) {
      if (!card || typeof card.id !== 'string') continue;
      if (!cards.has(card.id)) order.push(card.id);
      cards.set(card.id, card);
    }
  }

  const setId = server?.id ?? local?.id ?? seed?.id ?? '';
  const eraSource = {
    id: setId,
    releaseDate: server?.releaseDate || local?.releaseDate || seed?.releaseDate || '',
    era: server?.era || local?.era || seed?.era,
  };
  const merged: SetT = {
    ...(seed as SetT),
    ...(local as SetT),
    ...(server as SetT),
    // Heal imageless / wrong-era Basic Energy (DB rows imported before
    // era-correct Energy scans were wired in) — custom images win.
    cards: fillBasicEnergyImages(
      order.map((cid) => cards.get(cid) as CardT),
      setId,
      eraOfSet(eraSource),
      eraSource.releaseDate,
    ),
  };
  // Empty server fields must not blank out local/seed values.
  for (const field of ['name', 'releaseDate', 'galleryUrl', 'packArt'] as const) {
    if (!merged[field]) merged[field] = local?.[field] || seed?.[field] || merged[field];
  }
  if (merged.logo == null) merged.logo = local?.logo ?? seed?.logo ?? null;
  if (merged.symbol == null) merged.symbol = local?.symbol ?? seed?.symbol ?? null;
  return merged;
}
