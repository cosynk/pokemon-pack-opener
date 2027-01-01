// Seed data for Scarlet & Violet group D:
//   Journey Together, Destined Rivals, Black Bolt, White Flare.
//
// Adapted from scripts/seed-mega-sets.mjs. Sources (real data only):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact name match in /sets; full card list incl.
//     secret rares; imageLow = TCGdex high.webp).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Group found by exact set-name match after the
//     "SV09: "/"SV10: "/"SV: " prefix; cards matched by printed number
//     (extendedData Number) with a name cross-check. Unmatched or
//     ambiguous cards keep image=null (TCGdex imageLow remains the
//     fallback) and are reported — never guessed.
//   - Black Bolt / White Flare pattern variants: TCGplayer lists the
//     Poké Ball Pattern and Master Ball Pattern printings as distinct
//     products sharing the base card's printed number. They are seeded
//     as their own cards (id = base id + "-poke-ball"/"-master-ball",
//     name as on TCGplayer, slotRarity "Poké Ball Pattern" /
//     "Master Ball Pattern", own product image; imageLow = same image
//     because the TCGdex scan shows the non-pattern printing).
//     EXCEPTION (verified 2027-01-01): TCGplayer has no image at all
//     for most BB/WF pattern products (TCGCSV imageCount=0; CDN URL
//     returns 403) — Black Bolt 76/152 and White Flare 149/152 pattern
//     images are missing. The script HEAD-verifies every pattern
//     image; missing ones get image=null and imageLow = the base
//     card's TCGdex scan (real card, pattern foil not visible), so
//     the app shows the card instead of a broken image and Admin
//     flags it as missing an image. Never a guessed URL.
//     TCGdex does NOT list pattern variants separately (verified:
//     its card lists are exactly the 172/173 base cards).
//     Regular reverse-holo printings also exist physically (TCGplayer
//     pull-rate article: pattern foils are "in addition to their base
//     versions and regular Reverse Holo versions"), but TCGplayer has
//     no separate reverse-holo products, so reverse slots draw the
//     base Common/Uncommon/Rare cards as in other sets.
//   - Basic Energy: the 8 era-correct Scarlet & Violet energies,
//     TCGCSV group "SVE: Scarlet & Violet Energies" (24382),
//     "Basic <Type> Energy - 001..008", products 475425-475432
//     (verified by name + Number + Rarity, images HEAD-checked).
//     Same ids as lib/basic-energy.ts.
//   - galleryUrl: official tcg.pokemon.com gallery, only where the
//     exact URL was search-indexed/verified on 2027-01-01. Black Bolt
//     and White Flare share one combined gallery page.
//   - releaseDate: from TCGdex (per group instructions). NOTE: TCGdex
//     says 2025-07-17 for Black Bolt/White Flare, while TCGCSV
//     publishedOn and pokemon.com say the English release was
//     2025-07-18; the script reports the mismatch, notes file flags it.
//
// Outputs (does not touch app/store/config code):
//   lib/data/sv/<setId>.json    { set: SetT }
//   public/pack-<setId>.jpg     sealed booster pack art (1000px)
//
// Usage: node scripts/seed-sv-group-d.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const SETS = [
  { id: 'journey-together', name: 'Journey Together', releaseDate: '2025-03-28', galleryUrl: 'https://tcg.pokemon.com/galleries/journey-together/', patterns: false },
  { id: 'destined-rivals', name: 'Destined Rivals', releaseDate: '2025-05-30', galleryUrl: 'https://tcg.pokemon.com/galleries/destined-rivals/', patterns: false },
  // Combined official gallery for the pair (title names both sets).
  { id: 'black-bolt', name: 'Black Bolt', releaseDate: '2025-07-18', // English release; TCGdex lists 2025-07-17
    galleryUrl: 'https://tcg.pokemon.com/galleries/black-white/', patterns: true },
  { id: 'white-flare', name: 'White Flare', releaseDate: '2025-07-18', // English release; TCGdex lists 2025-07-17
    galleryUrl: 'https://tcg.pokemon.com/galleries/black-white/', patterns: true },
];

// Canonical slot rarity names. TCGdex casing differs for some
// ("Double rare", "Illustration rare", "Special illustration rare",
// "Hyper rare"), so mapping is case-insensitive; anything else is
// reported unmapped. "Black White Rare" is TCGdex's exact raw name
// for the BB/WF top rarity (2 cards per set) and maps to itself.
// No ACE SPEC Rare exists in any of these four sets (verified in the
// rarity tallies); it stays in the map so a future data change would
// surface as a count, not an unmapped rarity.
const RARITY_CANONICAL = new Map([
  'Common', 'Uncommon', 'Rare', 'Double Rare', 'Ultra Rare',
  'Illustration Rare', 'Special Illustration Rare', 'Hyper Rare',
  'ACE SPEC Rare', 'Black White Rare',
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

// Name cross-check normalization (same as seed-mega-sets.mjs): case,
// accents, curly apostrophes, punctuation, parenthetical/bracket
// suffixes, TCGplayer's trailing " - 001/086" printed-number suffix,
// gender symbols (TCGplayer writes "Team Rocket's Nidoran F" for
// Team Rocket's Nidoran♀), and TCGplayer's energy symbol letters.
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

// Pattern variant detection. TCGplayer names them
// "<Card> (Poke Ball Pattern)" / "<Card> (Master Ball Pattern)"
// (no accent on "Poke" in product names).
const patternKind = (p) => {
  if (/\(Poke Ball Pattern\)/.test(p.name)) return 'poke-ball';
  if (/\(Master Ball Pattern\)/.test(p.name)) return 'master-ball';
  return null;
};
const PATTERN_SLOT_RARITY = { 'poke-ball': 'Poké Ball Pattern', 'master-ball': 'Master Ball Pattern' };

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

  // --- TCGCSV group (exact name after "SVxx: "/"SV: " prefix) ---
  const group = groups.find((g) => g.name.replace(/^[^:]+:\s*/, '') === cfg.name);
  let products = [];
  if (!group) problems.push('NOT in TCGCSV — no TCGplayer images/pack art');
  else {
    products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
    console.log(`  TCGCSV group ${group.groupId} "${group.name}" publishedOn=${group.publishedOn} products=${products.length}`);
    if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
      problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate} (TCGdex date kept; see notes)`);
    }
  }

  // Numbered products split into base printings vs pattern variants,
  // each keyed by printed numerator; duplicates within a bucket are
  // ambiguous and never guessed.
  const buckets = { base: new Map(), 'poke-ball': new Map(), 'master-ball': new Map() };
  for (const p of products) {
    const num = extOf(p).Number;
    if (!num) continue;
    const m = String(num).match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!m) { problems.push(`unparseable Number "${num}" on product ${p.productId} ${p.name}`); continue; }
    const key = parseInt(m[1], 10);
    if (parseInt(m[2], 10) !== official) problems.push(`denominator ${num} != official ${official} (${p.name})`);
    const kind = patternKind(p) ?? 'base';
    if (kind !== 'base' && !cfg.patterns) problems.push(`pattern product in non-pattern set: ${p.productId} ${p.name}`);
    if (!buckets[kind].has(key)) buckets[kind].set(key, []);
    buckets[kind].get(key).push(p);
  }
  const bucketCounts = Object.fromEntries(Object.entries(buckets)
    .map(([k, v]) => [k, [...v.values()].reduce((a, arr) => a + arr.length, 0)]));
  console.log(`  numbered products by bucket: ${JSON.stringify(bucketCounts)}`);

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
    const candidates = buckets.base.get(parseInt(card.localId, 10)) ?? [];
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
      unmatched.push(`${card.localId} ${card.name} (no TCGplayer base product with that number)`);
    } else {
      unmatched.push(`${card.localId} ${card.name} (ambiguous: ${candidates.length} base products ${candidates.map((p) => p.productId).join(',')})`);
    }
    return card;
  });

  // --- Pattern variant cards (Black Bolt / White Flare) ---
  // Each pattern product must resolve to exactly one TCGdex base card
  // by printed number, with the stripped product name matching the
  // base card's name. Orphans/ambiguities are reported, not seeded.
  const patternCards = [];
  const patternProblems = [];
  let patternMatched = 0;
  if (cfg.patterns) {
    const baseByNumerator = new Map(cards.map((c) => [parseInt(c.localId, 10), c]));
    for (const kind of ['poke-ball', 'master-ball']) {
      for (const [numerator, candidates] of [...buckets[kind].entries()].sort((a, b) => a[0] - b[0])) {
        if (candidates.length !== 1) {
          patternProblems.push(`${kind} #${numerator}: ambiguous ${candidates.length} products ${candidates.map((p) => p.productId).join(',')}`);
          continue;
        }
        const p = candidates[0];
        const base = baseByNumerator.get(numerator);
        if (!base) { patternProblems.push(`${kind} product ${p.productId} "${p.name}": no TCGdex base card #${numerator}`); continue; }
        const stripped = p.name.replace(/\s*\((?:Poke|Master) Ball Pattern\)\s*/, ' ').trim();
        if (normName(stripped) !== normName(base.name)) {
          patternProblems.push(`${kind} product ${p.productId} "${p.name}": stripped name != base "${base.name}" (#${numerator})`);
          continue;
        }
        const image = tcgImg(p.productId);
        patternCards.push({
          id: `${base.id}-${kind}`,
          localId: base.localId,
          // Name as on TCGplayer (pattern suffix included), minus any
          // " - NNN/086" printed-number infix/suffix (e.g. TCGplayer's
          // "Audino - 074/086 (Poke Ball Pattern)").
          name: p.name.replace(/\s+-\s+\d+\s*\/\s*\d+(?=\s*(?:\(|$))/, '')
            .replace('(Poke Ball Pattern)', '(Poké Ball Pattern)'), // unify spelling with Prismatic
          rarity: base.rarity,
          slotRarity: PATTERN_SLOT_RARITY[kind],
          category: base.category,
          types: base.types,
          illustrator: base.illustrator,
          hp: base.hp,
          stage: base.stage,
          image,
          imageLow: image,
          _baseImageLow: base.imageLow,
        });
        patternMatched++;
        const tcgRarity = extOf(p).Rarity;
        if (tcgRarity && base.rarity && tcgRarity !== base.rarity) {
          rarityDisagreements.push(`${base.localId} ${p.name}: base rarity "${base.rarity}" vs TCGplayer pattern-product rarity "${tcgRarity}"`);
        }
      }
    }
    // HEAD-verify pattern images: TCGplayer never uploaded most of
    // them (imageCount=0, CDN 403). Missing -> image=null with the
    // base card's TCGdex scan as imageLow fallback (see header).
    let patternImageMissing = 0;
    await mapPool(patternCards, 12, async (c) => {
      let status = 0;
      try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; } catch { status = 0; }
      if (status !== 200) {
        c.image = null;
        c.imageLow = c._baseImageLow;
        patternImageMissing++;
      }
      delete c._baseImageLow;
    });
    console.log(`  pattern images verified on TCGplayer CDN: ${patternCards.length - patternImageMissing}/${patternCards.length} (missing ${patternImageMissing} -> image=null, base-scan imageLow fallback)`);
    console.log(`  pattern cards seeded: ${patternCards.length} (poke-ball ${patternCards.filter((c) => c.slotRarity === 'Poké Ball Pattern').length}, master-ball ${patternCards.filter((c) => c.slotRarity === 'Master Ball Pattern').length})`);
    if (patternProblems.length) console.log(`  PATTERN PROBLEMS (${patternProblems.length}): ${patternProblems.join(' | ')}`);
  }

  // Interleave variants after their base card: sort by printed number,
  // then base < poke-ball < master-ball.
  const variantOrder = (c) => (c.id.endsWith('-master-ball') ? 2 : c.id.endsWith('-poke-ball') ? 1 : 0);
  const allCards = [...cards, ...patternCards]
    .sort((a, b) => parseInt(a.localId, 10) - parseInt(b.localId, 10) || variantOrder(a) - variantOrder(b));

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
  const bySlotRarityAll = {};
  for (const c of allCards) bySlotRarityAll[c.slotRarity] = (bySlotRarityAll[c.slotRarity] ?? 0) + 1;
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n, d) => `${((100 * n) / d).toFixed(1)}%`;
  console.log(`  cards: TCGdex listed=${setDetail.cards?.length} base generated=${cards.length} + pattern ${patternCards.length} + 8 energy = ${set.cards.length}`);
  console.log(`  base rarity counts: ${JSON.stringify(byRarity)}`);
  console.log(`  slotRarity counts (base+pattern): ${JSON.stringify(bySlotRarityAll)}`);
  console.log(`  image coverage base (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched, cards.length)}), fallback-only ${fallbackOnly}, none ${noImage}`);
  if (cfg.patterns) console.log(`  image coverage pattern: matched products ${patternMatched}/${patternCards.length}, with live TCGplayer image ${patternCards.filter((c) => c.image).length}/${patternCards.length}`);
  if (unmappedRarities.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmappedRarities))}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.slice(0, 10).map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  const dupIds = allCards.map((c) => c.id).filter((id, i, arr) => arr.indexOf(id) !== i);
  if (dupIds.length) console.log(`  DUPLICATE card ids: ${dupIds.join(', ')}`);
  console.log(`  file: lib/data/sv/${cfg.id}.json ${statSync(outPath).size} bytes`);

  // Spot-check image URLs (first / middle / last base + one of each pattern).
  const withImg = cards.filter((c) => c.image);
  const picks = [withImg[0], withImg[Math.floor(withImg.length / 2)], withImg[withImg.length - 1],
    patternCards.find((c) => c.slotRarity === 'Poké Ball Pattern' && c.image),
    patternCards.find((c) => c.slotRarity === 'Master Ball Pattern' && c.image)].filter(Boolean);
  for (const c of picks) {
    let status;
    try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; }
    catch (e) { status = `ERR ${e.message}`; }
    console.log(`  spot-check ${c.localId} ${c.name}: HEAD ${status} ${c.image}`);
  }
  if (problems.length) console.log(`  PROBLEMS: ${problems.join(' | ')}`);
}
console.log('\nDone.');
