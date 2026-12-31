// Fetches real card data from TCGdex (https://api.tcgdex.net/v2/en) and writes
// lib/data/sets.json. Run: node scripts/seed-tcgdex.mjs
// Sources: set "30th" (30th Celebration, 161 cards) + "30th-c" (Classic Collection, 30).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.tcgdex.net/v2/en';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function get(path) {
  const r = await fetch(`${API}${path}`, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`TCGdex ${path} -> ${r.status}`);
  return r.json();
}

async function fetchSet(setId) {
  const set = await get(`/sets/${setId}`);
  const cards = [];
  for (const brief of set.cards ?? []) {
    const c = await get(`/cards/${brief.id}`);
    cards.push({
      id: c.id,
      localId: String(c.localId),
      name: c.name,
      rarity: c.rarity ? c.rarity.replace(/\b\w/g, (m) => m.toUpperCase()).replace('Rare','Rare') : null,
      category: c.category ?? null,
      types: c.types ?? [],
      illustrator: c.illustrator ?? null,
      hp: c.hp ?? null,
      stage: c.stage ?? null,
      image: c.image ? `${c.image}/high.webp` : null,
      imageLow: c.image ? `${c.image}/low.webp` : null,
    });
    process.stdout.write(`\r${setId}: ${cards.length}/${set.cards.length}`);
  }
  process.stdout.write('\n');
  return { set, cards };
}

const main = await fetchSet('30th');
const classic = await fetchSet('30th-c');

// Pikachu Rare is a subset label, not necessarily a TCGdex rarity string.
// Cards #023-052 are the guaranteed Pikachu slot (verified pack structure).
for (const c of main.cards) {
  const n = parseInt(c.localId, 10);
  if (n >= 23 && n <= 52) c.slotRarity = 'Pikachu Rare';
  else c.slotRarity = c.rarity;
}
for (const c of classic.cards) c.slotRarity = 'Classic Collection';

// Basic Energy: search TCGdex for this set's energies; if absent, record names only.
let energies = [];
try {
  const res = await get('/cards?category=Energy&rarity=Common');
  energies = (Array.isArray(res) ? res : []).filter((c) => String(c.id).startsWith('30th'));
} catch { /* fall through to names-only */ }

const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];
const energyCards = ENERGY_TYPES.map((t) => {
  const found = energies.find((e) => (e.name ?? '').toLowerCase().includes(t.toLowerCase()));
  return {
    id: found?.id ?? `30th-energy-${t.toLowerCase()}`,
    localId: found ? String(found.localId ?? '') : '',
    name: `${t} Energy`,
    rarity: 'Basic Energy',
    slotRarity: 'Basic Energy',
    category: 'Energy',
    types: [t],
    illustrator: 'YOSHIROTTEN',
    hp: null, stage: null,
    image: found?.image ? `${found.image}/high.webp` : null,
    imageLow: found?.image ? `${found.image}/low.webp` : null,
  };
});

const out = {
  generatedAt: new Date().toISOString(),
  source: 'TCGdex API https://api.tcgdex.net/v2/en (sets 30th, 30th-c)',
  sets: [
    {
      id: '30th-celebration',
      tcgdexId: '30th',
      name: '30th Celebration',
      releaseDate: main.set.releaseDate ?? '2026-09-16',
      galleryUrl: 'https://tcg.pokemon.com/en-us/galleries/30th-celebration/',
      logo: main.set.logo ? `${main.set.logo}.webp` : null,
      symbol: main.set.symbol ? `${main.set.symbol}.webp` : null,
      packArt: '/pack-art.jpg',
      published: true,
      cards: [...main.cards, ...classic.cards, ...energyCards],
    },
  ],
};

mkdirSync(join(root, 'lib/data'), { recursive: true });
writeFileSync(join(root, 'lib/data/sets.json'), JSON.stringify(out, null, 1));

const all = out.sets[0].cards;
const byRarity = {};
for (const c of all) byRarity[c.slotRarity ?? 'null'] = (byRarity[c.slotRarity ?? 'null'] ?? 0) + 1;
console.log('total cards', all.length);
console.log('by slotRarity', byRarity);
console.log('missing image', all.filter((c) => !c.image).map((c) => `${c.localId} ${c.name}`));
console.log('missing rarity', all.filter((c) => !c.rarity).map((c) => `${c.localId} ${c.name}`));
