// Swap card images to TCGplayer's higher-resolution scans (660x920 /
// 716x1000 vs TCGdex high.webp 600x825), keeping TCGdex high as fallback.
// Also fills Classic Collection images (TCGdex has none) from TCGplayer.
//
// Source: TCGCSV (free mirror of the TCGplayer catalog).
// Main set mapping is by printed card number (extendedData Number, e.g.
// "001/128", "R/RGB") — never guessed. Classic Collection mapping is by
// printed ORIGINAL number (Charizard 4/102, Pikachu 58/102, ...) with a
// name cross-check, via the verified table below (our localId is the
// TCGdex 30th-c sequence, not the printed number). Cards with no exact
// match keep their existing image (or none) and are reported.
//
// Basic Energy: the 8 foil 30th Celebration Energy live in TCGplayer's
// "MEE: Mega Evolution Energies" group (009-016, products 713248-713255),
// wired in lib/basic-energy.ts + sets.json directly (verified 2026-12-31).
//
// Usage: node scripts/apply-tcgplayer-images.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dataPath = join(here, '..', 'lib', 'data', 'sets.json');
const data = JSON.parse(readFileSync(dataPath, 'utf8'));

const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA
const groups = (await (await fetch('https://tcgcsv.com/tcgplayer/3/groups', { headers })).json()).results;

async function productsOf(groupName) {
  const group = groups.find((g) => g.name === groupName);
  if (!group) throw new Error(`TCGplayer group "${groupName}" not found`);
  const products = (await (await fetch(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`, { headers })).json()).results;
  return { group, products };
}

const extOf = (p) => Object.fromEntries((p.extendedData ?? []).map((e) => [e.name, e.value]));
const imgUrl = (p) => `https://tcgplayer-cdn.tcgplayer.com/product/${p.productId}_in_1000x1000.jpg`;

// --- Main set (161 cards, by printed number) ---
const { group, products } = await productsOf('ME: 30th Celebration');
const byNumber = new Map();
for (const p of products) {
  const ext = extOf(p);
  if (ext.Number) byNumber.set(ext.Number, p);
}

// --- Classic Collection (30 cards, by printed original number) ---
// Verified against TCGCSV group 24837 on 2026-12-31: every printed number
// below matches the known original printing, and the product name matches
// our card name modulo suffixes like "(Delta Species)", "(Prime)",
// "LV.X", "(Supporter)". Darkrai & Cresselia LEGEND: 019 has no attacks
// in TCGdex (top half, 99/102), 020 has the attacks (bottom, 100/102);
// the ascending printed-number order of the whole list confirms it.
const CLASSIC_PRINTED = {
  '30th-c-001': '4/102', // Charizard (Base Set)
  '30th-c-002': '5/109', // Delcatty
  '30th-c-003': '11/113', // Metagross (Delta Species)
  '30th-c-004': '11/101', // Genesect EX (Team Plasma)
  '30th-c-005': '18/132', // Misty
  '30th-c-006': '19/109', // Dark Tyranitar
  '30th-c-007': '25/111', // Sneasel
  '30th-c-008': '33/181', // Pikachu & Zekrom GX
  '30th-c-009': '41/122', // Greninja BREAK
  '30th-c-010': '43/146', // Uxie
  '30th-c-011': '47/127', // Crobat G
  '30th-c-012': '050/185', // Raikou
  '30th-c-013': '57/111', // Buzzwole GX
  '30th-c-014': '58/102', // Pikachu (Base Set)
  '30th-c-015': '69/132', // Erika's Jigglypuff
  '30th-c-016': '85/124', // Rayquaza EX
  '30th-c-017': '89/149', // Solgaleo GX
  '30th-c-018': '94/102', // Gengar (Prime)
  '30th-c-019': '99/102', // Darkrai & Cresselia LEGEND (Top)
  '30th-c-020': '100/102', // Darkrai & Cresselia LEGEND (Bottom)
  '30th-c-021': '101/101', // N (Supporter)
  '30th-c-022': '106/106', // Palkia LV.X
  '30th-c-023': '106/160', // M Gardevoir EX
  '30th-c-024': '106/105', // Shining Celebi
  '30th-c-025': '108/115', // Scizor ex
  '30th-c-026': '114/264', // Mew VMAX
  '30th-c-027': '123/172', // Arceus VSTAR
  '30th-c-028': '138/202', // Zacian V
  '30th-c-029': '149/147', // Lugia (Crystal)
  '30th-c-030': '203/193', // Magikarp
};
const { group: classicGroup, products: classicProducts } = await productsOf('ME: 30th Celebration Classic Collection');
const classicByNumber = new Map();
for (const p of classicProducts) {
  const ext = extOf(p);
  if (ext.Number) classicByNumber.set(ext.Number, p);
}
// Name cross-check: strip parenthetical suffixes / LV.X, normalize case.
const normName = (s) => s.toLowerCase().replace(/\s*\([^)]*\)\s*/g, '').replace(/\s+lv\.x$/, '').trim();

let swapped = 0;
let classicFilled = 0;
const unmatched = [];
for (const set of data.sets) {
  for (const card of set.cards) {
    if (card.slotRarity === 'Classic Collection') {
      const printed = CLASSIC_PRINTED[card.id];
      const product = printed ? classicByNumber.get(printed) : undefined;
      if (!product || normName(product.name) !== normName(card.name)) {
        unmatched.push(`${card.id} ${card.name} (printed ${printed ?? '?'}, TCGplayer: ${product?.name ?? 'none'})`);
        continue;
      }
      card.image = imgUrl(product);
      card.imageLow = card.imageLow ?? null; // no TCGdex image exists for Classic
      classicFilled++;
      continue;
    }
    if (!card.image) continue; // Basic Energy: no verified TCGplayer image, untouched
    const number = /^\d+$/.test(card.localId) ? `${card.localId}/128` : `${card.localId}/RGB`;
    const product = byNumber.get(number);
    if (!product) { unmatched.push(`${card.localId} ${card.name}`); continue; }
    const tcgdexHigh = card.image.includes('tcgdex.net') ? card.image : card.imageLow;
    card.image = imgUrl(product);
    card.imageLow = tcgdexHigh; // fallback if TCGplayer CDN fails (see CardFace onError)
    swapped++;
  }
}

writeFileSync(dataPath, JSON.stringify(data, null, 1) + '\n');
const missing = data.sets.flatMap((s) => s.cards).filter((c) => !c.image);
console.log(`Swapped ${swapped} main-set images to TCGplayer (group ${group.groupId}).`);
console.log(`Filled ${classicFilled} Classic Collection images from TCGplayer (group ${classicGroup.groupId}).`);
console.log(`Cards still without images: ${missing.length} (${missing.map((c) => c.name).join(', ')})`);
console.log(unmatched.length ? `Unmatched (kept existing image): ${unmatched.join(', ')}` : 'Unmatched: none');
