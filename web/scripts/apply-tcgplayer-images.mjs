// Swap card images to TCGplayer's higher-resolution scans (660x920 /
// 716x1000 vs TCGdex high.webp 600x825), keeping TCGdex high as fallback.
//
// Source: TCGCSV (free mirror of the TCGplayer catalog).
// Mapping is by printed card number (extendedData Number, e.g. "001/128",
// "R/RGB") — never guessed. Cards with no exact number match keep their
// existing image and are reported.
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
const group = groups.find((g) => g.name === 'ME: 30th Celebration');
if (!group) throw new Error('TCGplayer group "ME: 30th Celebration" not found');

const products = (await (await fetch(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`, { headers })).json()).results;
const byNumber = new Map();
for (const p of products) {
  const ext = Object.fromEntries((p.extendedData ?? []).map((e) => [e.name, e.value]));
  if (ext.Number) byNumber.set(ext.Number, p);
}

let swapped = 0;
const unmatched = [];
for (const set of data.sets) {
  for (const card of set.cards) {
    if (!card.image) continue; // Classic Collection / Energy: no image yet, untouched
    const number = /^\d+$/.test(card.localId) ? `${card.localId}/128` : `${card.localId}/RGB`;
    const product = byNumber.get(number);
    if (!product) { unmatched.push(`${card.localId} ${card.name}`); continue; }
    const tcgdexHigh = card.image.includes('tcgdex.net') ? card.image : card.imageLow;
    card.image = `https://tcgplayer-cdn.tcgplayer.com/product/${product.productId}_in_1000x1000.jpg`;
    card.imageLow = tcgdexHigh; // fallback if TCGplayer CDN fails (see CardFace onError)
    swapped++;
  }
}

writeFileSync(dataPath, JSON.stringify(data, null, 1) + '\n');
console.log(`Swapped ${swapped} card images to TCGplayer (group ${group.groupId}).`);
console.log(unmatched.length ? `Unmatched (kept existing image): ${unmatched.join(', ')}` : 'Unmatched: none');
