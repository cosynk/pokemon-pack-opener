// Seed data for Scarlet & Violet group A (4 sets):
//   Scarlet & Violet (base), Paldea Evolved, Obsidian Flames, 151.
// Coordinator note: this is one parallel group; consolidate SETS below
// into scripts/seed-sv-sets.mjs with the other SV groups. Each entry
// carries its own tcgdexName / tcgcsvName because they differ from the
// display name for two sets (see table).
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact tcgdexName match in /sets; full card list
//     incl. secret rares; imageLow = TCGdex high.webp).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Group found by exact tcgcsvName match after the
//     "SVxx: " / "SV: " prefix; cards matched by printed number
//     (extendedData Number) with a name cross-check. Unmatched /
//     ambiguous cards keep image=null (TCGdex imageLow remains the
//     fallback) and are reported — never guessed.
//   - Basic Energy: the 8 standard Mega Evolution energies, same
//     verified TCGplayer product ids as lib/basic-energy.ts
//     (MEE group, products 656263-656270), for consistency with the
//     Mega sets. SV-era standard energies DO exist as distinct
//     products in TCGCSV group "SVE: Scarlet & Violet Energies"
//     (Basic <Type> Energy - 001..008, products 475425-475432; later
//     printings 009-016 and 017-024 also exist) — noted, not used.
//   - 151 Cosmos Holofoil Basic Energy: distinct TCGplayer products
//     "Basic <Type> Energy (Cosmos Holo)" in that same SVE group
//     (products 517177-517184, printed SVE numbers 001-008, TCGplayer
//     rarity "Common"). They are NOT in the "SV: Scarlet & Violet 151"
//     group. Included for 151 only, slotRarity "Cosmos Energy".
//   - galleryUrl: official tcg.pokemon.com gallery, only where the
//     exact URL was verified on 2027-01-01. Paldea Evolved's was
//     verified via the "See card gallery" link on its official
//     expansion page (search-indexed). The other three galleries were
//     not search-indexed / not verifiable that way, so they stay ''.
//
// Outputs (does not touch app/store/config code):
//   lib/data/sv/<setId>.json   { set: SetT }
//   public/pack-<setId>.jpg    sealed booster pack art (1000px)
//
// Usage: node scripts/seed-sv-group-a.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

// id = app set id; name = display name; tcgdexName = exact TCGdex set
// name; tcgcsvName = exact TCGCSV group name after the "SVxx: "/"SV: "
// prefix. Verified 2027-01-01 against both APIs.
const SETS = [
  {
    id: 'scarlet-violet', name: 'Scarlet & Violet',
    tcgdexName: 'Scarlet & Violet', tcgcsvName: 'Scarlet & Violet Base Set',
    releaseDate: '2023-03-31', galleryUrl: '',
  },
  {
    id: 'paldea-evolved', name: 'Paldea Evolved',
    tcgdexName: 'Paldea Evolved', tcgcsvName: 'Paldea Evolved',
    releaseDate: '2023-06-09',
    galleryUrl: 'https://tcg.pokemon.com/en-us/galleries/paldea-evolved/',
  },
  {
    id: 'obsidian-flames', name: 'Obsidian Flames',
    tcgdexName: 'Obsidian Flames', tcgcsvName: 'Obsidian Flames',
    releaseDate: '2023-08-11', galleryUrl: '',
  },
  {
    id: 'scarlet-violet-151', name: '151',
    tcgdexName: '151', tcgcsvName: 'Scarlet & Violet 151',
    releaseDate: '2023-09-22', galleryUrl: '',
    cosmosEnergy: true,
  },
];

// Canonical slot rarity names. TCGdex casing differs for some
// ("Double rare", "Illustration rare", "Special illustration rare",
// "Hyper rare"), so mapping is case-insensitive; anything else is
// reported unmapped. ACE SPEC Rare does not occur in these four sets
// (it debuted later in the SV era) but is mapped for consolidation.
const RARITY_CANONICAL = new Map([
  'Common', 'Uncommon', 'Rare', 'Double Rare', 'Illustration Rare',
  'Ultra Rare', 'Special Illustration Rare', 'Hyper Rare', 'ACE SPEC Rare',
].map((r) => [r.toLowerCase(), r]));

// Standard Mega Evolution Basic Energy (see lib/basic-energy.ts).
const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];
const ENERGY_PRODUCT_IDS = {
  Grass: 656263, Fire: 656264, Water: 656265, Lightning: 656266,
  Psychic: 656267, Fighting: 656268, Darkness: 656269, Metal: 656270,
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
// punctuation, parenthetical/bracket suffixes (e.g. TCGplayer's
// "Professor's Research [Professor Sada]"), TCGplayer's trailing
// printed-number suffix (" - 001/198", or bare " 60/197" as on
// Obsidian Flames Finizen/Tadbulb), gender symbols (TCGplayer
// writes "Nidoran F" for Nidoran♀), and TCGplayer's energy symbol
// letters ("Bubbly W Energy" = Bubbly Water Energy).
const ENERGY_LETTERS = { g: 'grass', r: 'fire', w: 'water', l: 'lightning', p: 'psychic', f: 'fighting', d: 'darkness', m: 'metal', c: 'colorless' };
const normName = (s) => (s ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[’‘]/g, "'")
  .replace(/♀/g, ' f').replace(/♂/g, ' m')
  .replace(/\s*(\([^)]*\)|\[[^\]]*\])\s*/g, ' ')
  .replace(/\s+-?\s*\d+\s*\/\s*\S+\s*$/, '')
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

// SVE Energies group (Cosmos Holo energy for 151 + SV-era standard
// energy note). Fetched once; matched by exact name after prefix.
const sveGroup = groups.find((g) => g.name.replace(/^[^:]+:\s*/, '') === 'Scarlet & Violet Energies');
const sveProducts = sveGroup
  ? (await getJson(`https://tcgcsv.com/tcgplayer/3/${sveGroup.groupId}/products`)).results
  : [];
console.log(`SVE group: ${sveGroup ? `${sveGroup.groupId} "${sveGroup.name}" products=${sveProducts.length}` : 'NOT FOUND'}`);
for (const type of ENERGY_TYPES) {
  const std = sveProducts.find((p) => p.name === `Basic ${type} Energy - 00${ENERGY_TYPES.indexOf(type) + 1}`);
  const cosmos = sveProducts.find((p) => p.name === `Basic ${type} Energy (Cosmos Holo)`);
  console.log(`  SVE ${type}: standard ${std ? `${std.productId} "${std.name}" Number=${extOf(std).Number}` : 'NOT FOUND'}; cosmos ${cosmos ? `${cosmos.productId} "${cosmos.name}" Number=${extOf(cosmos).Number} Rarity=${extOf(cosmos).Rarity}` : 'NOT FOUND'}`);
}

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];

  // --- TCGdex set (exact name match) ---
  const brief = tcgdexSets.find((s) => s.name === cfg.tcgdexName);
  if (!brief) { console.log(`  !! NOT in TCGdex — skipped, nothing fabricated`); continue; }
  const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
  const official = setDetail.cardCount?.official;
  console.log(`  TCGdex id=${brief.id} name="${brief.name}" releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${official} cards listed=${setDetail.cards?.length}`);
  if (setDetail.releaseDate !== cfg.releaseDate) problems.push(`releaseDate mismatch: config ${cfg.releaseDate} vs TCGdex ${setDetail.releaseDate}`);

  const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

  // --- TCGCSV group (exact name after prefix) ---
  const group = groups.find((g) => g.name.replace(/^[^:]+:\s*/, '') === cfg.tcgcsvName);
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

  // 151 only: Cosmos Holofoil Basic Energy, distinct SVE products.
  const cosmosCards = [];
  if (cfg.cosmosEnergy) {
    for (const type of ENERGY_TYPES) {
      const p = sveProducts.find((x) => x.name === `Basic ${type} Energy (Cosmos Holo)`);
      if (!p) { problems.push(`Cosmos Holo ${type} Energy not found in SVE group`); continue; }
      const image = tcgImg(p.productId);
      let status;
      try { status = (await fetch(image, { method: 'HEAD', headers })).status; }
      catch (e) { status = `ERR ${e.message}`; }
      console.log(`  cosmos ${type}: product ${p.productId} "${p.name}" Number=${extOf(p).Number} Rarity=${extOf(p).Rarity} image HEAD ${status}`);
      if (status !== 200) problems.push(`Cosmos ${type} image HEAD ${status}`);
      cosmosCards.push({
        id: `${cfg.id}-cosmos-energy-${type.toLowerCase()}`,
        localId: '',
        name: p.name,
        rarity: 'Cosmos Energy',
        slotRarity: 'Cosmos Energy',
        category: 'Energy',
        types: [type],
        illustrator: null,
        hp: null,
        stage: null,
        image,
        imageLow: image,
      });
    }
  }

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
    cards: [...cards, ...energyCards, ...cosmosCards],
  };
  const outPath = join(root, 'lib/data/sv', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const byRarity = {};
  for (const c of cards) byRarity[c.slotRarity] = (byRarity[c.slotRarity] ?? 0) + 1;
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n) => `${((100 * n) / cards.length).toFixed(1)}%`;
  console.log(`  cards: TCGdex listed=${setDetail.cards?.length} generated=${cards.length} (+8 energy${cosmosCards.length ? ` +${cosmosCards.length} cosmos` : ''} = ${set.cards.length})`);
  console.log(`  rarity counts: ${JSON.stringify(byRarity)}`);
  console.log(`  ACE SPEC Rare count: ${byRarity['ACE SPEC Rare'] ?? 0}`);
  const energyInSet = cards.filter((c) => c.category === 'Energy');
  console.log(`  Energy-category cards inside TCGdex set list (${energyInSet.length}): ${energyInSet.map((c) => `${c.localId} ${c.name} [${c.slotRarity}]`).join(' | ')}`);
  console.log(`  image coverage (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched)}), fallback-only ${fallbackOnly} (${pct(fallbackOnly)}), none ${noImage} (${pct(noImage)})`);
  if (unmappedRarities.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmappedRarities))}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements TCGdex vs TCGplayer (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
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
