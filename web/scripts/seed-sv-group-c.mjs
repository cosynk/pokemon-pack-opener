// Seed data for Scarlet & Violet group C:
//   Shrouded Fable, Stellar Crown, Surging Sparks, Prismatic Evolutions.
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact name match in /sets; full card list incl.
//     secret rares; imageLow = TCGdex high.webp).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Group found by exact set-name match after the
//     "SVxx: "/"SV: " prefix; cards matched by printed number
//     (extendedData Number "x/y") with a name cross-check.
//     Unmatched/ambiguous cards keep image=null (TCGdex imageLow
//     remains the fallback) and are reported — never guessed.
//     Products whose Number has no denominator (e.g. Shrouded
//     Fable's 8 pack Basic Energy, Number "1".."8") are NOT set
//     cards and are reported separately, never matched.
//   - Prismatic Evolutions pattern variants: TCGplayer lists
//     "(Poke Ball Pattern)" / "(Master Ball Pattern)" products
//     sharing printed numbers with base cards. Each becomes its
//     own card: id = base id + "-poke-ball"/"-master-ball",
//     name = base name + " (Poké Ball Pattern)"/" (Master Ball
//     Pattern)", slotRarity = "Poké Ball Pattern"/"Master Ball
//     Pattern", rarity = base card's rarity, own TCGplayer image
//     (also used as imageLow; TCGdex has no variant image).
//     Base cards match only the non-pattern product.
//   - Basic Energy: the 8 era-correct Scarlet & Violet energies,
//     TCGCSV group "SVE: Scarlet & Violet Energies" (24382),
//     "Basic <Type> Energy - 001..008", products 475425-475432
//     (verified by name + Number + Rarity, images HEAD-checked).
//     Same ids as lib/basic-energy.ts.
//   - galleryUrl: '' for all four — no official
//     tcg.pokemon.com/en-us/galleries/<slug>/ URL could be verified
//     from search indexing on 2027-01-01 (site soft-200s), so none
//     is guessed. See lib/data/sv/NOTES-group-c.md for odds research.
//
// Outputs (does not touch app/store/config code):
//   lib/data/sv/<setId>.json   { set: SetT }
//   public/pack-<setId>.jpg    sealed booster pack art (1000px)
//
// Usage: node scripts/seed-sv-group-c.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const SETS = [
  { id: 'shrouded-fable', name: 'Shrouded Fable', releaseDate: '2024-08-02', galleryUrl: '', expectedTotal: 99 },
  { id: 'stellar-crown', name: 'Stellar Crown', releaseDate: '2024-09-13', galleryUrl: '', expectedTotal: 175 },
  { id: 'surging-sparks', name: 'Surging Sparks', releaseDate: '2024-11-08', galleryUrl: '', expectedTotal: 252 },
  { id: 'prismatic-evolutions', name: 'Prismatic Evolutions', releaseDate: '2025-01-17', galleryUrl: '', expectedTotal: 180, patternVariants: true },
];

// Canonical slot rarity names. TCGdex casing differs for some
// ("Double rare", "Illustration rare", ...), so mapping is
// case-insensitive; anything else is reported unmapped.
const RARITY_CANONICAL = new Map([
  'Common', 'Uncommon', 'Rare', 'Double Rare', 'Ultra Rare',
  'Illustration Rare', 'Special Illustration Rare', 'Hyper Rare',
  'ACE SPEC Rare',
].map((r) => [r.toLowerCase(), r]));

// Era-correct Basic Energy (see lib/basic-energy.ts).
const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];
const ENERGY_PRODUCT_IDS = {
  Grass: 475425, Fire: 475426, Water: 475427, Lightning: 475428,
  Psychic: 475429, Fighting: 475430, Darkness: 475431, Metal: 475432,
};
const tcgImg = (productId) => `https://tcgplayer-cdn.tcgplayer.com/product/${productId}_in_1000x1000.jpg`;

// TCGplayer spells it "(Poke Ball Pattern)" (no accent) in product names.
const PATTERNS = [
  { key: 'poke', re: /\(Poke Ball Pattern\)\s*$/i, idSuffix: '-poke-ball', label: 'Poké Ball Pattern' },
  { key: 'master', re: /\(Master Ball Pattern\)\s*$/i, idSuffix: '-master-ball', label: 'Master Ball Pattern' },
];
const patternOf = (p) => PATTERNS.find((pat) => pat.re.test(p.name)) ?? null;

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

// Name cross-check normalization (same as seed-mega-sets.mjs).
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
  if (setDetail.cardCount?.total !== cfg.expectedTotal) problems.push(`TCGdex total ${setDetail.cardCount?.total} != expected ${cfg.expectedTotal}`);

  const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

  // --- TCGCSV group (exact name after "SVxx: "/"SV: " prefix) ---
  const group = groups.find((g) => g.name.replace(/^[^:]+:\s*/, '') === cfg.name);
  let products = [];
  if (!group) problems.push('NOT in TCGCSV — no TCGplayer images/pack art');
  else {
    products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
    console.log(`  TCGCSV group ${group.groupId} "${group.name}" abbreviation=${group.abbreviation} publishedOn=${group.publishedOn} products=${products.length}`);
    if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
      problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate}`);
    }
  }

  // Numbered "x/y" products by printed numerator, split base vs pattern.
  // Number without denominator = not a set card (pack Basic Energy).
  const byNumerator = new Map();
  const patternProducts = [];
  const nonSetNumbered = [];
  for (const p of products) {
    const num = extOf(p).Number;
    if (!num) continue;
    const m = String(num).match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!m) { nonSetNumbered.push(`${p.productId} "${p.name}" Number="${num}"`); continue; }
    if (parseInt(m[2], 10) !== official) problems.push(`denominator ${num} != official ${official} (${p.name})`);
    const pat = patternOf(p);
    if (pat) {
      if (!cfg.patternVariants) problems.push(`unexpected pattern product in non-pattern set: ${p.productId} "${p.name}"`);
      patternProducts.push({ product: p, pat, numerator: parseInt(m[1], 10) });
      continue;
    }
    const key = parseInt(m[1], 10);
    if (!byNumerator.has(key)) byNumerator.set(key, []);
    byNumerator.get(key).push(p);
  }
  if (nonSetNumbered.length) console.log(`  non-set numbered products excluded (${nonSetNumbered.length}): ${nonSetNumbered.join(' | ')}`);

  // --- Build base cards ---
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
      unmatched.push(`${card.localId} ${card.name} (no non-pattern TCGplayer product with that number)`);
    } else {
      unmatched.push(`${card.localId} ${card.name} (ambiguous: ${candidates.length} products ${candidates.map((p) => p.productId).join(',')})`);
    }
    return card;
  });
  cards.sort((a, b) => parseInt(a.localId, 10) - parseInt(b.localId, 10));
  const baseByNumerator = new Map(cards.map((c) => [parseInt(c.localId, 10), c]));

  // --- Pattern variants (Prismatic Evolutions) ---
  const variantCards = [];
  const variantProblems = [];
  const variantCounts = {};
  for (const { product: p, pat, numerator } of patternProducts) {
    const base = baseByNumerator.get(numerator);
    if (!base) { variantProblems.push(`${p.productId} "${p.name}" (no base card ${numerator})`); continue; }
    const stripped = p.name.replace(pat.re, '').trim();
    if (normName(stripped) !== normName(base.name)) {
      variantProblems.push(`${p.productId} "${p.name}" (name mismatch vs base "${base.name}")`);
      continue;
    }
    const tcgRarity = extOf(p).Rarity;
    if (tcgRarity && tcgRarity !== base.rarity) {
      variantProblems.push(`${p.productId} "${p.name}" (TCGplayer rarity "${tcgRarity}" != base rarity "${base.rarity}")`);
      continue;
    }
    const image = tcgImg(p.productId);
    variantCards.push({
      id: `${base.id}${pat.idSuffix}`,
      localId: base.localId,
      name: `${base.name} (${pat.label})`,
      rarity: base.rarity,
      slotRarity: pat.label,
      category: base.category,
      types: base.types,
      illustrator: base.illustrator,
      hp: base.hp,
      stage: base.stage,
      image,
      imageLow: image,
    });
    variantCounts[pat.label] = (variantCounts[pat.label] ?? 0) + 1;
  }
  if (cfg.patternVariants) {
    console.log(`  pattern products in catalog: ${patternProducts.length}; variants included: ${variantCards.length} ${JSON.stringify(variantCounts)}`);
    const byBaseRarity = {};
    for (const v of variantCards) {
      const k = `${v.slotRarity} / ${v.rarity}`;
      byBaseRarity[k] = (byBaseRarity[k] ?? 0) + 1;
    }
    console.log(`  variant base-rarity breakdown: ${JSON.stringify(byBaseRarity)}`);
    if (variantProblems.length) console.log(`  VARIANT PROBLEMS (${variantProblems.length}): ${variantProblems.join(' | ')}`);
  }

  // Interleave variants after their base card (base, Poké Ball, Master Ball).
  const variantRank = (c) => (c.id.endsWith('-poke-ball') ? 1 : c.id.endsWith('-master-ball') ? 2 : 0);
  const allCards = [...cards, ...variantCards].sort((a, b) =>
    parseInt(a.localId, 10) - parseInt(b.localId, 10) || variantRank(a) - variantRank(b));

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
    cards: [...allCards, ...energyCards],
  };
  const outPath = join(root, 'lib/data/sv', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const byRarity = {};
  for (const c of cards) byRarity[c.slotRarity] = (byRarity[c.slotRarity] ?? 0) + 1;
  const bySlot = {};
  for (const c of allCards) bySlot[c.slotRarity] = (bySlot[c.slotRarity] ?? 0) + 1;
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n) => `${((100 * n) / cards.length).toFixed(1)}%`;
  console.log(`  cards: TCGdex listed=${setDetail.cards?.length} base generated=${cards.length} variants=${variantCards.length} (+8 energy = ${set.cards.length} total)`);
  console.log(`  base rarity counts: ${JSON.stringify(byRarity)}`);
  if (variantCards.length) console.log(`  slotRarity counts incl variants: ${JSON.stringify(bySlot)}`);
  console.log(`  image coverage base (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched)}), fallback-only ${fallbackOnly} (${pct(fallbackOnly)}), none ${noImage} (${pct(noImage)})`);
  if (variantCards.length) console.log(`  image coverage variants: TCGplayer ${variantCards.filter((c) => c.image).length}/${variantCards.length}`);
  if (unmappedRarities.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmappedRarities))}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements TCGdex vs TCGplayer (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  const ids = set.cards.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('duplicate card ids in output');
  console.log(`  file: lib/data/sv/${cfg.id}.json ${statSync(outPath).size} bytes`);

  // Spot-check image URLs (first / middle / last base + first of each variant kind).
  const withImg = cards.filter((c) => c.image);
  const picks = [withImg[0], withImg[Math.floor(withImg.length / 2)], withImg[withImg.length - 1],
    variantCards.find((c) => c.slotRarity === 'Poké Ball Pattern'),
    variantCards.find((c) => c.slotRarity === 'Master Ball Pattern')].filter(Boolean);
  for (const c of picks) {
    let status;
    try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; }
    catch (e) { status = `ERR ${e.message}`; }
    console.log(`  spot-check ${c.localId} ${c.name}: HEAD ${status} ${c.image}`);
  }
  if (problems.length) console.log(`  PROBLEMS: ${problems.join(' | ')}`);
}
console.log('\nDone.');
