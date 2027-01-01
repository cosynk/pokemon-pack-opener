// Seed data for Sword & Shield group D:
//   Astral Radiance, Pokémon GO, Lost Origin, Silver Tempest,
//   Crown Zenith (incl. Trainer Gallery / Galarian Gallery subsets).
//
// Adapted from scripts/seed-sv-group-d.mjs. Sources (real data only):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (main set + gallery subset found by exact name match in /sets;
//     full card list incl. secret rares; imageLow = TCGdex high.webp
//     for main-set cards — TCGdex has NO scans for TG/GG subset cards,
//     so subset imageLow = the TCGplayer image itself).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Groups found by exact set-name match after the
//     "SWSHxx: "/"SWSH: " prefix (accent-insensitive, for Pokémon GO);
//     gallery subsets are their own TCGCSV groups. Cards matched by
//     printed number (extendedData Number) with a name cross-check.
//     Unmatched or ambiguous cards keep image=null and are reported —
//     never guessed. Every seeded image URL is HEAD-verified.
//   - Pokémon GO peelable Ditto: TCGplayer lists the three disguise
//     printings (Spinarak 006, Numel 013, Bidoof 059) as distinct
//     "(Peelable Ditto)" products sharing the base card's printed
//     number. Seeded as own cards (id = base id + "-peelable-ditto",
//     name as on TCGplayer, rarity "Common", slotRarity
//     "Peelable Ditto", own product image), interleaved after their
//     base card. TCGdex does not list them separately. The Ditto
//     underneath is card 053/078 (Holo Rare), seeded normally.
//   - Basic Energy: the 8 era-correct Sword & Shield energies,
//     unnumbered "<Type> Energy" products in the TCGCSV
//     "SWSH01: Sword & Shield Base Set" group (2585), products
//     208031-208038 (Card Type "Basic Energy", ©2020; Fairy
//     209565 excluded — discontinued, 8 types only). Same ids
//     as lib/basic-energy.ts.
//   - galleryUrl: '' for all five. No exact official
//     tcg.pokemon.com gallery URL could be verified 2027-01-01
//     (site is bot-walled and returns 200 for fake slugs too, and no
//     exact URL is search-indexed), so none was guessed from the
//     URL pattern — same convention as SV groups A/B/C.
//   - releaseDate: English release, matches TCGdex and TCGCSV
//     publishedOn for all five sets (script reports any mismatch).
//
// slotRarity mapping (documented in lib/data/swsh/NOTES-group-d.md):
//   TCGdex rarity is kept verbatim in `rarity`; `slotRarity` splits
//   the two TCGdex buckets that mix measured pull-rate tiers:
//   - "Ultra Rare" (TCGdex) -> by TCGplayer product-name suffix:
//       "(Alternate Full Art)" -> "Alternate Art"
//       "(Texture Full Art)"   -> "Texture Energy" (Crown Zenith)
//       "(Full Art)"           -> "Full Art" (Pokémon) /
//                                 "Full Art Trainer" (Trainer)
//       no suffix (normal V/VMAX/VSTAR that TCGdex files as Ultra
//       Rare, e.g. Astral Starmie V 030, Crown Rayquaza VMAX 102)
//                              -> "Holo Rare V" / "Holo Rare VMAX" /
//                                 "Holo Rare VSTAR" by stage
//   - "Secret Rare" (TCGdex) -> "Rainbow Rare" below the set's
//     goldFrom number, "Gold Secret Rare" at/above it (the gold
//     block is the tail of the secret numbering in every SWSH set;
//     boundaries in SETS below, card counts cross-checked against
//     TCGplayer's measured rainbow/gold card counts). Crown Zenith's
//     lone secret (Pikachu 160) is neither rainbow nor gold ->
//     "Secret Rare".
//   - Gallery subsets: every TG card -> "Trainer Gallery", every
//     GG card -> "Galarian Gallery" (raw TCGdex rarity preserved in
//     `rarity`; note TCGdex/TCGplayer disagree on some subset
//     rarities — see NOTES).
//   - Everything else maps to itself: Common, Uncommon, Rare,
//     Holo Rare, Holo Rare V, Holo Rare VMAX, Holo Rare VSTAR,
//     Radiant Rare. No reverse-holo duplicate entries are seeded;
//     reverse slots draw base Common/Uncommon/Rare(/Holo Rare)
//     cards as in other sets.
//
// Outputs (does not touch app/store/config code):
//   lib/data/swsh/<setId>.json  { set: SetT }
//   public/pack-<setId>.jpg     sealed booster pack art (1000px)
//
// Usage: node scripts/seed-swsh-group-d.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const SETS = [
  { id: 'astral-radiance', name: 'Astral Radiance', releaseDate: '2022-05-27',
    subset: { name: 'Astral Radiance Trainer Gallery', slotRarity: 'Trainer Gallery' },
    goldFrom: 208, // secrets 190-207 Rainbow (18), 208-216 Gold (9)
    peelable: false },
  { id: 'pokemon-go', name: 'Pokémon GO', releaseDate: '2022-07-01',
    subset: null,
    goldFrom: 86, // secrets 079-085 Rainbow (7), 086-088 Gold (3)
    peelable: true },
  { id: 'lost-origin', name: 'Lost Origin', releaseDate: '2022-09-09',
    subset: { name: 'Lost Origin Trainer Gallery', slotRarity: 'Trainer Gallery' },
    goldFrom: 212, // secrets 197-211 Rainbow (15), 212-217 Gold (6)
    peelable: false },
  { id: 'silver-tempest', name: 'Silver Tempest', releaseDate: '2022-11-11',
    subset: { name: 'Silver Tempest Trainer Gallery', slotRarity: 'Trainer Gallery' },
    goldFrom: 210, // secrets 196-209 Rainbow (14), 210-215 Gold (6)
    peelable: false },
  { id: 'crown-zenith', name: 'Crown Zenith', releaseDate: '2023-01-20',
    subset: { name: 'Crown Zenith Galarian Gallery', slotRarity: 'Galarian Gallery' },
    goldFrom: null, // lone secret Pikachu 160/159 -> "Secret Rare"
    peelable: false },
];

// Era-correct Basic Energy (see lib/basic-energy.ts).
const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal'];
const ENERGY_PRODUCT_IDS = {
  Grass: 208034, Fire: 208033, Water: 208038, Lightning: 208035,
  Psychic: 208037, Fighting: 208032, Darkness: 208031, Metal: 208036,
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

// Name cross-check normalization (same as seed-sv-group-d.mjs): case,
// accents, curly apostrophes, punctuation, parenthetical/bracket
// suffixes ("(Full Art)", "(Secret) (192)", "[Professor Willow]"),
// TCGplayer's trailing " - 198/189" printed-number suffix (which can
// sit before a "(Secret)" suffix, so parentheticals strip first),
// gender symbols, and TCGplayer's energy symbol letters.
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

// slotRarity for a main-set card. `product` is the matched TCGplayer
// product (or null); its name suffix splits TCGdex "Ultra Rare".
function slotRarityFor(cfg, card, product, problems) {
  const raw = card.rarity;
  if (raw === 'Secret Rare') {
    if (cfg.goldFrom == null) return 'Secret Rare';
    return parseInt(card.localId, 10) >= cfg.goldFrom ? 'Secret Rare' : 'Rainbow Rare';
  }
  if (raw === 'Ultra Rare') {
    if (!product) { problems.push(`${card.localId} ${card.name}: Ultra Rare with no TCGplayer product — slotRarity left "Ultra Rare"`); return 'Ultra Rare'; }
    if (/\(Alternate Full Art\)/.test(product.name)) return 'Alternate Art';
    if (/\(Texture Full Art\)/.test(product.name)) return 'Texture Energy';
    if (/\(Full Art\)/.test(product.name)) return card.category === 'Trainer' ? 'Full Art' : 'Full Art';
    // Normal V/VMAX/VSTAR filed as Ultra Rare by TCGdex.
    if (card.stage === 'VMAX') return 'VMAX';
    if (card.stage === 'VSTAR') return 'VSTAR';
    return 'Pokémon V';
  }
  return raw ?? 'Unknown';
}

const tcgdexSets = await getJson('https://api.tcgdex.net/v2/en/sets');
const groups = (await getJson('https://tcgcsv.com/tcgplayer/3/groups')).results;
// Group lookup: exact set name after the "SWSHxx: "/"SWSH: " prefix,
// accent-insensitive (TCGCSV writes "Pokemon GO", TCGdex "Pokémon GO").
const groupFor = (name) => groups.find(
  (g) => normName(g.name.replace(/^[^:]+:\s*/, '')) === normName(name));

mkdirSync(join(root, 'lib/data/swsh'), { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];

  // --- TCGdex main set + gallery subset (exact name match) ---
  const brief = tcgdexSets.find((s) => s.name === cfg.name);
  if (!brief) { console.log(`  !! NOT in TCGdex — skipped, nothing fabricated`); continue; }
  const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
  const official = setDetail.cardCount?.official;
  console.log(`  TCGdex id=${brief.id} releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${official} cards listed=${setDetail.cards?.length}`);
  if (setDetail.releaseDate !== cfg.releaseDate) problems.push(`releaseDate mismatch: config ${cfg.releaseDate} vs TCGdex ${setDetail.releaseDate}`);
  const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

  let subsetBrief = null, subsetDetails = [];
  if (cfg.subset) {
    subsetBrief = tcgdexSets.find((s) => s.name === cfg.subset.name);
    if (!subsetBrief) problems.push(`subset "${cfg.subset.name}" NOT in TCGdex`);
    else {
      const sub = await getJson(`https://api.tcgdex.net/v2/en/sets/${subsetBrief.id}`);
      console.log(`  TCGdex subset id=${subsetBrief.id} releaseDate=${sub.releaseDate} cardCount total=${sub.cardCount?.total} official=${sub.cardCount?.official} cards listed=${sub.cards?.length}`);
      subsetDetails = await mapPool(sub.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));
    }
  }

  // --- TCGCSV groups ---
  const loadGroup = async (name) => {
    const group = groupFor(name);
    if (!group) { problems.push(`"${name}" NOT in TCGCSV — no TCGplayer images`); return { group: null, products: [] }; }
    const products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
    console.log(`  TCGCSV group ${group.groupId} "${group.name}" publishedOn=${group.publishedOn} products=${products.length}`);
    if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
      problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate} for "${name}"`);
    }
    return { group, products };
  };
  const { products } = await loadGroup(cfg.name);
  const subsetProducts = cfg.subset ? (await loadGroup(cfg.subset.name)).products : [];

  // Numbered main products split into base printings vs peelable
  // Ditto variants, keyed by printed numerator; duplicates within a
  // bucket are ambiguous and never guessed.
  const buckets = { base: new Map(), peelable: new Map() };
  for (const p of products) {
    const num = extOf(p).Number;
    if (!num) continue;
    const m = String(num).match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!m) { problems.push(`unparseable Number "${num}" on product ${p.productId} ${p.name}`); continue; }
    if (parseInt(m[2], 10) !== official) problems.push(`denominator ${num} != official ${official} (${p.name})`);
    const kind = /\(Peelable Ditto\)/.test(p.name) ? 'peelable' : 'base';
    if (kind === 'peelable' && !cfg.peelable) problems.push(`peelable product in non-GO set: ${p.productId} ${p.name}`);
    const key = parseInt(m[1], 10);
    if (!buckets[kind].has(key)) buckets[kind].set(key, []);
    buckets[kind].get(key).push(p);
  }
  // Subset products keyed by full printed localId ("TG01", "GG01").
  const subsetBucket = new Map();
  for (const p of subsetProducts) {
    const num = extOf(p).Number;
    if (!num) { problems.push(`subset product without Number: ${p.productId} ${p.name}`); continue; }
    const m = String(num).match(/^((?:TG|GG)\d+)\s*\/\s*(?:TG|GG)\d+$/);
    if (!m) { problems.push(`unparseable subset Number "${num}" on product ${p.productId} ${p.name}`); continue; }
    if (!subsetBucket.has(m[1])) subsetBucket.set(m[1], []);
    subsetBucket.get(m[1]).push(p);
  }
  console.log(`  numbered products: main base=${[...buckets.base.values()].reduce((a, x) => a + x.length, 0)} peelable=${[...buckets.peelable.values()].reduce((a, x) => a + x.length, 0)} subset=${[...subsetBucket.values()].reduce((a, x) => a + x.length, 0)}`);

  // --- Build cards ---
  const unmatched = [];
  const rarityDisagreements = [];
  let tcgMatched = 0;
  const buildCard = (c, candidates, slotRarityOverride) => {
    const card = {
      id: c.id,
      localId: String(c.localId),
      name: c.name,
      rarity: c.rarity ?? null,
      slotRarity: slotRarityOverride ?? 'Unknown', // set below for main cards
      category: c.category ?? null,
      types: c.types ?? [],
      illustrator: c.illustrator ?? null,
      hp: c.hp ?? null,
      stage: c.stage ?? null,
      image: null,
      imageLow: c.image ? `${c.image}/high.webp` : null,
    };
    let product = null;
    if (candidates.length === 1) {
      const p = candidates[0];
      if (normName(p.name) === normName(card.name)) {
        product = p;
        card.image = tcgImg(p.productId);
        tcgMatched++;
        const tcgRarity = extOf(p).Rarity;
        // TCGplayer files every normal V/VMAX/VSTAR + full art as
        // "Ultra Rare" and gallery cards as Ultra/Secret, so only
        // flag disagreements outside those known scheme differences.
        const knownSchemeDiff =
          (tcgRarity === 'Ultra Rare' && ['Pokémon V', 'VMAX', 'VSTAR', 'Ultra Rare', 'Rare', 'Holo Rare', 'Full Art'].includes(card.rarity)) ||
          (tcgRarity === 'Secret Rare' && card.rarity === 'Secret Rare');
        if (tcgRarity && card.rarity && tcgRarity !== card.rarity && !knownSchemeDiff) {
          rarityDisagreements.push(`${card.localId} ${card.name}: TCGdex "${card.rarity}" vs TCGplayer "${tcgRarity}"`);
        }
      } else {
        unmatched.push(`${card.localId} ${card.name} (name mismatch vs TCGplayer "${p.name}")`);
      }
    } else if (candidates.length === 0) {
      unmatched.push(`${card.localId} ${card.name} (no TCGplayer product with that number)`);
    } else {
      unmatched.push(`${card.localId} ${card.name} (ambiguous: ${candidates.length} products ${candidates.map((p) => p.productId).join(',')})`);
    }
    if (!slotRarityOverride) card.slotRarity = slotRarityFor(cfg, card, product, problems);
    // Subset cards have no TCGdex scan; fall back to the TCGplayer image.
    if (!card.imageLow && card.image) card.imageLow = card.image;
    return card;
  };

  const mainCards = details.map((c) => buildCard(c, buckets.base.get(parseInt(c.localId, 10)) ?? [], null));
  const subsetCards = subsetDetails.map((c) => buildCard(c, subsetBucket.get(String(c.localId)) ?? [], cfg.subset.slotRarity));

  // --- Peelable Ditto variant cards (Pokémon GO) ---
  const peelableCards = [];
  if (cfg.peelable) {
    const baseByNumerator = new Map(mainCards.map((c) => [parseInt(c.localId, 10), c]));
    for (const [numerator, candidates] of [...buckets.peelable.entries()].sort((a, b) => a[0] - b[0])) {
      if (candidates.length !== 1) { problems.push(`peelable #${numerator}: ambiguous ${candidates.length} products`); continue; }
      const p = candidates[0];
      const base = baseByNumerator.get(numerator);
      if (!base) { problems.push(`peelable product ${p.productId} "${p.name}": no base card #${numerator}`); continue; }
      const stripped = p.name.replace(/\s*\(Peelable Ditto\)\s*/, ' ').trim();
      if (normName(stripped) !== normName(base.name)) {
        problems.push(`peelable product ${p.productId} "${p.name}": stripped name != base "${base.name}" (#${numerator})`);
        continue;
      }
      const image = tcgImg(p.productId);
      peelableCards.push({
        id: `${base.id}-peelable-ditto`,
        localId: base.localId,
        name: p.name,
        rarity: 'Common',
        slotRarity: 'Peelable Ditto',
        category: base.category,
        types: base.types,
        illustrator: base.illustrator,
        hp: base.hp,
        stage: base.stage,
        image,
        imageLow: image,
      });
    }
    console.log(`  peelable Ditto cards seeded: ${peelableCards.length}`);
  }

  // Order: main by printed number (peelable right after its base),
  // then gallery subset by TG/GG number, then Basic Energy.
  const mainSorted = [...mainCards, ...peelableCards].sort((a, b) =>
    parseInt(a.localId, 10) - parseInt(b.localId, 10) ||
    (a.id.endsWith('-peelable-ditto') ? 1 : 0) - (b.id.endsWith('-peelable-ditto') ? 1 : 0));
  const subsetSorted = [...subsetCards].sort((a, b) =>
    parseInt(a.localId.replace(/\D/g, ''), 10) - parseInt(b.localId.replace(/\D/g, ''), 10));
  const allCards = [...mainSorted, ...subsetSorted];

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
    if (normName(p.name) === normName(`${cfg.name} Booster Pack`)) return 0;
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

  // --- HEAD-verify every seeded card image (incl. energy) ---
  // A matched product can still have no uploaded image (TCGCSV
  // imageCount=0, CDN 403 — e.g. Astral Radiance Absol 097, product
  // 272298). Those get image=null and keep the TCGdex scan as
  // imageLow, so the app shows the real card instead of a broken
  // image and Admin flags it as missing. Never a guessed URL.
  const withImages = [...allCards, ...energyCards].filter((c) => c.image);
  let headOk = 0;
  const headBad = [];
  await mapPool(withImages, 12, async (c) => {
    let status = 0;
    try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; } catch { status = 0; }
    if (status === 200) headOk++;
    else {
      headBad.push(`${c.localId} ${c.name}: HEAD ${status} ${c.image} -> image=null, imageLow fallback kept`);
      if (c.imageLow === c.image) c.imageLow = null;
      c.image = null;
    }
  });

  // --- Write JSON ---
  const set = {
    id: cfg.id,
    tcgdexId: brief.id,
    name: cfg.name,
    releaseDate: cfg.releaseDate,
    galleryUrl: '',
    logo: null,
    symbol: null,
    packArt: `/pack-${cfg.id}.jpg`,
    published: true,
    cards: [...allCards, ...energyCards],
  };
  const outPath = join(root, 'lib/data/swsh', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const bySlotRarity = {};
  for (const c of allCards) bySlotRarity[c.slotRarity] = (bySlotRarity[c.slotRarity] ?? 0) + 1;
  const byRawRarity = {};
  for (const c of allCards) byRawRarity[c.rarity] = (byRawRarity[c.rarity] ?? 0) + 1;
  const fallbackOnly = allCards.filter((c) => !c.image && c.imageLow).length;
  const noImage = allCards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n, d) => `${((100 * n) / d).toFixed(1)}%`;
  console.log(`  cards: main=${mainCards.length} + peelable ${peelableCards.length} + subset ${subsetCards.length} + 8 energy = ${set.cards.length}`);
  console.log(`  raw rarity counts: ${JSON.stringify(byRawRarity)}`);
  console.log(`  slotRarity counts: ${JSON.stringify(bySlotRarity)}`);
  console.log(`  image coverage (excl energy): TCGplayer matched ${tcgMatched + peelableCards.length}/${allCards.length} (${pct(tcgMatched + peelableCards.length, allCards.length)}), fallback-only ${fallbackOnly}, none ${noImage}`);
  console.log(`  image HEAD sweep (incl energy): ${headOk}/${withImages.length} OK${headBad.length ? ` BAD: ${headBad.join(' | ')}` : ''}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = allCards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.slice(0, 10).map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  const dupIds = set.cards.map((c) => c.id).filter((id, i, arr) => arr.indexOf(id) !== i);
  if (dupIds.length) console.log(`  DUPLICATE card ids: ${dupIds.join(', ')}`);
  console.log(`  file: lib/data/swsh/${cfg.id}.json ${statSync(outPath).size} bytes`);
  if (problems.length) console.log(`  PROBLEMS: ${problems.join(' | ')}`);
}
console.log('\nDone.');
