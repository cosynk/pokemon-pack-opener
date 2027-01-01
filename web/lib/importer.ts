import { eraOfSet, type CardT, type SetT } from './types';
import { ensureBasicEnergy } from './basic-energy';

const TCGDEX = 'https://api.tcgdex.net/v2/en';

export interface StagedImport {
  set: SetT;
  report: {
    sourceUrl: string;
    galleryTitle: string | null;
    tcgdexSetId: string | null;
    cardCount: number;
    missingImages: string[];
    missingRarity: string[];
    duplicates: string[];
    packConfigStatus: string;
    oddsStatus: string;
    notes: string[];
  };
}

function slugFromUrl(url: string): string {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] ?? '';
  } catch { return ''; }
}

/**
 * Import a set from an official gallery URL.
 * The gallery page renders cards via JS, so: (1) fetch the page for its
 * title/metadata to identify the set, (2) map the slug to a TCGdex set by
 * name, (3) pull real card data/images from TCGdex. Nothing is fabricated;
 * anything missing is reported for admin review. Never auto-publishes.
 */
export async function importFromGalleryUrl(url: string): Promise<StagedImport> {
  const notes: string[] = [];
  let galleryTitle: string | null = null;
  try {
    const page = await fetch(url, { headers: { 'user-agent': 'PackOpenerImporter/1.0' } });
    const html = await page.text();
    galleryTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null;
    notes.push(`Gallery page fetched (${page.status}); title: ${galleryTitle ?? 'not found'}. Cards render via JS, so card data comes from TCGdex.`);
  } catch {
    notes.push('Gallery page could not be fetched; falling back to slug matching only.');
  }

  const slug = slugFromUrl(url);
  const setsRes = await fetch(`${TCGDEX}/sets`);
  if (!setsRes.ok) throw new Error(`TCGdex set list failed (${setsRes.status})`);
  const allSets = (await setsRes.json()) as { id: string; name: string }[];
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const match =
    allSets.find((s) => norm(s.name) === slug) ??
    allSets.find((s) => norm(s.name).includes(slug) || slug.includes(norm(s.name))) ??
    allSets.find((s) => s.id === slug);
  if (!match) {
    throw new Error(
      `No TCGdex set matches gallery slug "${slug}". Use the CSV import fallback, or check the URL.`);
  }
  notes.push(`Matched TCGdex set "${match.name}" (${match.id}).`);

  const setRes = await fetch(`${TCGDEX}/sets/${match.id}`);
  if (!setRes.ok) throw new Error(`TCGdex set ${match.id} failed (${setRes.status})`);
  const setJson = await setRes.json();

  const cards: CardT[] = [];
  const briefs: { id: string }[] = setJson.cards ?? [];
  for (let start = 0; start < briefs.length; start += 12) {
    const batch = await Promise.all(briefs.slice(start, start + 12).map(async (brief) => {
      const r = await fetch(`${TCGDEX}/cards/${brief.id}`);
      if (!r.ok) { notes.push(`Card ${brief.id} failed to load (${r.status}) — skipped, add manually.`); return null; }
      return r.json();
    }));
    for (const c of batch) {
      if (!c) continue;
    cards.push({
      id: c.id,
      localId: String(c.localId),
      name: c.name,
      rarity: c.rarity ? String(c.rarity).replace(/\b\w/g, (m: string) => m.toUpperCase()) : null,
      slotRarity: c.rarity ? String(c.rarity).replace(/\b\w/g, (m: string) => m.toUpperCase()) : 'Unknown',
      category: c.category ?? null,
      types: c.types ?? [],
      illustrator: c.illustrator ?? null,
      hp: c.hp ?? null,
      stage: c.stage ?? null,
      image: c.image ? `${c.image}/high.webp` : null,
        imageLow: c.image ? `${c.image}/low.webp` : null,
      });
    }
  }

  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const c of cards) {
    if (seen.has(c.id)) duplicates.push(c.id);
    seen.add(c.id);
  }

  // Most sets don't list Basic Energy, but pack configs have an Energy
  // slot — append the 8 standard energies with era-correct artwork
  // (era derived from the set id / TCGdex release date).
  const setId = slug || match.id;
  const releaseDate = setJson.releaseDate ?? '';
  const era = eraOfSet({ id: setId, releaseDate });
  const withEnergy = ensureBasicEnergy(cards, setId, era, releaseDate);
  if (withEnergy.added) {
    notes.push(`Set had no Basic Energy cards — appended the 8 standard Basic Energy with ${era} era artwork.`);
  }
  const allCards = withEnergy.cards;

  const set: SetT = {
    id: setId,
    tcgdexId: match.id,
    name: match.name,
    releaseDate: setJson.releaseDate ?? '',
    galleryUrl: url,
    logo: setJson.logo ? `${setJson.logo}.webp` : null,
    symbol: setJson.symbol ? `${setJson.symbol}.webp` : null,
    packArt: '/pack-art.jpg',
    published: false,
    cards: allCards,
  };

  return {
    set,
    report: {
      sourceUrl: url,
      galleryTitle,
      tcgdexSetId: match.id,
      cardCount: allCards.length,
      missingImages: allCards.filter((c) => !c.image).map((c) => `#${c.localId} ${c.name}`),
      missingRarity: allCards.filter((c) => !c.rarity).map((c) => `#${c.localId} ${c.name}`),
      duplicates,
      packConfigStatus: 'Needs configuration — set a pack config before enabling openings.',
      oddsStatus: 'Unverified — no odds researched for this set yet. Configure in Pack Configurations.',
      notes,
    },
  };
}

/** CSV fallback: header row name,localId,rarity,types,image,illustrator */
export function parseCardsCsv(csv: string, setId: string): CardT[] {
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idx = (k: string) => header.indexOf(k);
  const cards: CardT[] = [];
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cells = line.split(',').map((c) => c.trim());
    const localId = cells[idx('localid')] ?? String(cards.length + 1);
    const rarity = cells[idx('rarity')] || null;
    cards.push({
      id: `${setId}-${localId}`,
      localId,
      name: cells[idx('name')] ?? 'Unknown',
      rarity,
      slotRarity: rarity ?? 'Unknown',
      category: cells[idx('category')] || null,
      types: (cells[idx('types')] ?? '').split('/').map((t) => t.trim()).filter(Boolean),
      illustrator: cells[idx('illustrator')] || null,
      hp: null, stage: null,
      image: cells[idx('image')] || null,
      imageLow: cells[idx('image')] || null,
    });
  }
  return cards;
}
