// Seed data for Scarlet & Violet group B (4 sets):
//   Paradox Rift, Paldean Fates, Temporal Forces, Twilight Masquerade.
// Adapted exactly from scripts/seed-mega-sets.mjs; coordinator
// consolidates the SV group scripts later — keep the SETS config
// table below as the single place to merge.
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact name match in /sets; full card list incl.
//     secret rares; imageLow = TCGdex high.webp). Release dates are
//     cross-checked against TCGdex setDetail.releaseDate at runtime.
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Group found by exact set-name match after the prefix
//     ("SV04: Paradox Rift", "SV: Paldean Fates",
//     "SV05: Temporal Forces", "SV06: Twilight Masquerade" — verified
//     against https://tcgcsv.com/tcgplayer/3/groups on 2027-01-01);
//     cards matched by printed number (extendedData Number) with a
//     name cross-check. Unmatched/ambiguous cards keep image=null
//     (TCGdex imageLow remains the fallback) and are reported —
//     never guessed.
//   - Basic Energy: the 8 era-correct Scarlet & Violet energies,
//     TCGCSV group "SVE: Scarlet & Violet Energies" (24382),
//     "Basic <Type> Energy - 001..008", products 475425-475432
//     (verified by name + Number + Rarity, images HEAD-checked).
//     Same ids as lib/basic-energy.ts.
//   - galleryUrl: '' for all four — no official tcg.pokemon.com
//     gallery URL was verifiable (search-indexed) on 2027-01-01,
//     and the site soft-200s, so nothing is guessed.
//
// Outputs (does not touch app/store/config code):
//   lib/data/sv/<setId>.json     { set: SetT }
//   public/pack-<setId>.jpg      sealed booster pack art (1000px)
//
// Usage: node scripts/seed-sv-group-b.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const SETS = [
  { id: 'paradox-rift', name: 'Paradox Rift', releaseDate: '2023-11-03', galleryUrl: '' },
  { id: 'paldean-fates', name: 'Paldean Fates', releaseDate: '2024-01-26', galleryUrl: '' },
  { id: 'temporal-forces', name: 'Temporal Forces', releaseDate: '2024-03-22', galleryUrl: '' },
  { id: 'twilight-masquerade', name: 'Twilight Masquerade', releaseDate: '2024-05-24', galleryUrl: '' },
]

// Canonical slot rarity names. TCGdex casing differs for some
// ("Double rare", "Illustration rare", "Special illustration rare"),
// so mapping is case-insensitive; anything else is reported unmapped.
const RARITY_CANONICAL = new Map([
  'Common', 'Uncommon', 'Rare', 'Double Rare', 'Ultra Rare',
  'Illustration Rare', 'Special Illustration Rare', 'Hyper Rare',
  'ACE SPEC Rare', 'Shiny Rare', 'Shiny Ultra Rare',
].map((r) => [r.toLowerCase(), r]));

// Era-correct Basic Energy (see lib/basic-energy.ts).
const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];
const ENERGY_PRODUCT_IDS = {
  Grass: 475425, Fire: 475426, Water: 475427, Lightning: 475428,
  Psychic: 475429, Fighting: 475430, Darkness: 475431, Metal: 475432,
};
const tcgImg = (productId) => `https://tcgplayer-cdn.tcgplayer.com/product/${productId}_in_1000x1000.jpg`;

async function fetchRetry(url, opts = {}, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers, ...opts });
      if (r.ok) return r;
      lastErr = new Error(`${url} -> ${r.status}`);
      if (r.status < 500 && r.status !== 429) throw lastErr;
    } catch (e) { lastErr = e; }
    await new Promise((res) => setTimeout(res, 500 * (i + 1)));
  }
  throw lastErr;
}
const getJson = async (url) => (await fetchRetry(url)).json();

async function mapPool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

// Name cross-check normalization: case, accents, curly apostrophes,
// punctuation, parenthetical/bracket suffixes (e.g. stadium halves
// "(Left)"/"(Right)"), TCGplayer's trailing " - 001/132" printed-number
// suffix, gender symbols (TCGplayer writes "Nidoran F" for Nidoran♀),
// and TCGplayer's energy symbol letters ("Bubbly W Energy" =
// Bubbly Water Energy, "Nitro R Energy" = Nitro Fire Energy,
// "Growing G Energy" = Growing Grass Energy).
const ENERGY_LETTERS = { g: 'grass', r: 'fire', w: 'water', l: 'lightning', p: 'psychic', f: 'fighting', d: 'darkness', m: 'metal', c: 'colorless' };
const normName = (s) => (s ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[’‘]/g, "'")
  .replace(/♀/g, ' f').replace(/♂/g, ' m')
  .replace(/\s*(\([^)]*\)|\[[^\]]*\])\s*/g, ' ')
  .replace(/\s+-\s+\d+\s*\/\s*\S+\s*$/, '')
  .replace(/[^a-z0-9' ]+/g, ' ')
  .replace(/\s+/g, ' ').trim()
  .replace(/\b([grwlpfdmc]) energy\b/g, (_, letter) => `${ENERGY_LETTERS[letter]} energy`);

const extOf = (p) => Object.fromEntries((p.extendedData ?? []).map((e) => [e.name, e.value]));

// Minimal JPEG/PNG dimension reader (validates the download is a real image).
function imageInfo(buf) {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) { // PNG
    return { format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) { // JPEG
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { format: 'jpeg', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  return null;
}

const tcgdexSets = await getJson('https://api.tcgdex.net/v2/en/sets');
const groups = (await getJson('https://tcgcsv.com/tcgplayer/3/groups')).results;

mkdirSync(join(root, 'lib/data/sv'), { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];

  // --- TCGdex set (exact name match) ---
  const brief = tcgdexSets.find((s) => s.name === cfg.name);
  if (!brief) { console.log(`  !! NOT in TCGdex — skipped, nothing fabricated`); continue; }
  const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
  const official = setDetail.cardCount?.official;
  console.log(`  TCGdex id=${brief.id} releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${official} cards listed=${setDetail.cards?.length}`);
  if (setDetail.releaseDate !== cfg.releaseDate) problems.push(`releaseDate mismatch: config ${cfg.releaseDate} vs TCGdex ${setDetail.releaseDate}`);

  const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

  // --- TCGCSV group (exact name after "ME0x: " prefix) ---
  const group = groups.find((g) => g.name.replace(/^[^:]+:\s*/, '') === cfg.name);
  let products = [];
  if (!group) problems.push('NOT in TCGCSV — no TCGplayer images/pack art');
  else {
    products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
    console.log(`  TCGCSV group ${group.groupId} "${group.name}" publishedOn=${group.publishedOn} products=${products.length}`);
    if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
      problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate}`);
    }
  }

  // Numbered products by printed numerator; duplicates = ambiguous.
  const byNumerator = new Map();
  for (const p of products) {
    const num = extOf(p).Number;
    if (!num) continue;
    const m = String(num).match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!m) { problems.push(`unparseable Number "${num}" on product ${p.productId} ${p.name}`); continue; }
    const key = parseInt(m[1], 10);
    if (parseInt(m[2], 10) !== official) problems.push(`denominator ${num} != official ${official} (${p.name})`);
    if (!byNumerator.has(key)) byNumerator.set(key, []);
    byNumerator.get(key).push(p);
  }

  // --- Build cards ---
  const unmappedRarities = new Map();
  const unmatched = [];
  const rarityDisagreements = [];
  let tcgMatched = 0;
  const cards = details.map((c) => {
    const rawRarity = c.rarity ?? null;
    const rarity = rawRarity ? (RARITY_CANONICAL.get(rawRarity.toLowerCase()) ?? null) : null;
    if (!rarity) {
      unmappedRarities.set(String(rawRarity), (unmappedRarities.get(String(rawRarity)) ?? 0) + 1);
    }
    const card = {
      id: c.id,
      localId: String(c.localId),
      name: c.name,
      rarity: rarity ?? rawRarity,
      slotRarity: rarity ?? rawRarity ?? 'Unknown',
      category: c.category ?? null,
      types: c.types ?? [],
      illustrator: c.illustrator ?? null,
      hp: c.hp ?? null,
      stage: c.stage ?? null,
      image: null,
      imageLow: c.image ? `${c.image}/high.webp` : null,
    };
    const candidates = byNumerator.get(parseInt(card.localId, 10)) ?? [];
    if (candidates.length === 1) {
      const p = candidates[0];
      if (normName(p.name) === normName(card.name)) {
        card.image = tcgImg(p.productId);
        tcgMatched++;
        const tcgRarity = extOf(p).Rarity;
        if (tcgRarity && rarity && tcgRarity !== rarity) {
          rarityDisagreements.push(`${card.localId} ${card.name}: TCGdex "${rarity}" vs TCGplayer "${tcgRarity}"`);
        }
      } else {
        unmatched.push(`${card.localId} ${card.name} (name mismatch vs TCGplayer "${p.name}")`);
      }
    } else if (candidates.length === 0) {
      unmatched.push(`${card.localId} ${card.name} (no TCGplayer product with that number)`);
    } else {
      unmatched.push(`${card.localId} ${card.name} (ambiguous: ${candidates.length} products ${candidates.map((p) => p.productId).join(',')})`);
    }
    return card;
  });
  cards.sort((a, b) => parseInt(a.localId, 10) - parseInt(b.localId, 10));

  const energyCards = ENERGY_TYPES.map((type) => {
    const image = tcgImg(ENERGY_PRODUCT_IDS[type]);
    return {
      id: `${cfg.id}-energy-${type.toLowerCase()}`,
      localId: '',
      name: `${type} Energy`,
      rarity: 'Basic Energy',
      slotRarity: 'Basic Energy',
      category: 'Energy',
      types: [type],
      illustrator: null,
      hp: null,
      stage: null,
      image,
      imageLow: image,
    };
  });

  // --- Pack art: plain sealed booster pack preferred ---
  const EXCLUDE = /code card|box|bundle|elite trainer|\betb\b|blister|art bundle|case|display|tin|collection/i;
  const packCandidates = products.filter((p) => /booster pack/i.test(p.name) && !extOf(p).Number);
  const rank = (p) => {
    if (p.name === `${cfg.name} Booster Pack`) return 0;
    if (!EXCLUDE.test(p.name) && !/sleeved/i.test(p.name)) return 1;
    if (!EXCLUDE.test(p.name)) return 2; // sleeved
    return 3;
  };
  packCandidates.sort((a, b) => rank(a) - rank(b) || a.productId - b.productId);
  let packArtInfo = 'NONE FOUND';
  if (packCandidates.length) {
    const chosen = packCandidates[0];
    const url = tcgImg(chosen.productId);
    const buf = Buffer.from(await (await fetchRetry(url)).arrayBuffer());
    const info = imageInfo(buf);
    if (!info) problems.push(`pack art download from ${url} is not a valid JPEG/PNG (${buf.length} bytes)`);
    else {
      const dest = join(root, 'public', `pack-${cfg.id}.jpg`);
      writeFileSync(dest, buf);
      packArtInfo = `"${chosen.name}" (product ${chosen.productId}) ${info.format} ${info.width}x${info.height} ${buf.length} bytes -> public/pack-${cfg.id}.jpg`;
      if (rank(chosen) === 3) problems.push(`pack art fell back to excluded-type product "${chosen.name}" (only option)`);
    }
    console.log(`  pack candidates: ${packCandidates.map((p) => `"${p.name}"`).join(', ')}`);
  } else problems.push('no Booster Pack product in TCGCSV group');
  console.log(`  pack art: ${packArtInfo}`);

  // --- Write JSON ---
  const set = {
    id: cfg.id,
    tcgdexId: brief.id,
    name: cfg.name,
    releaseDate: cfg.releaseDate,
    galleryUrl: cfg.galleryUrl,
    logo: null,
    symbol: null,
    packArt: `/pack-${cfg.id}.jpg`,
    published: true,
    cards: [...cards, ...energyCards],
  };
  const outPath = join(root, 'lib/data/sv', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const byRarity = {};
  for (const c of cards) byRarity[c.slotRarity] = (byRarity[c.slotRarity] ?? 0) + 1;
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n) => `${((100 * n) / cards.length).toFixed(1)}%`;
  console.log(`  cards: TCGdex listed=${setDetail.cards?.length} generated=${cards.length} (+8 energy = ${set.cards.length})`);
  console.log(`  rarity counts: ${JSON.stringify(byRarity)}`);
  console.log(`  image coverage (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched)}), fallback-only ${fallbackOnly} (${pct(fallbackOnly)}), none ${noImage} (${pct(noImage)})`);
  if (unmappedRarities.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmappedRarities))}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements TCGdex vs TCGplayer (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.slice(0, 10).map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  console.log(`  file: lib/data/sv/${cfg.id}.json ${statSync(outPath).size} bytes`);

  // Spot-check 3 image URLs (first / middle / last with a TCGplayer image).
  const withImg = cards.filter((c) => c.image);
  const picks = [withImg[0], withImg[Math.floor(withImg.length / 2)], withImg[withImg.length - 1]].filter(Boolean);
  for (const c of picks) {
    let status;
    try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; }
    catch (e) { status = `ERR ${e.message}`; }
    console.log(`  spot-check ${c.localId} ${c.name}: HEAD ${status} ${c.image}`);
  }
  if (problems.length) console.log(`  PROBLEMS: ${problems.join(' | ')}`);
}
console.log('\nDone.');
