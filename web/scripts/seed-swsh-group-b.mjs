// Seed data for Sword & Shield group B (4 sets):
//   Vivid Voltage, Shining Fates (+ Shiny Vault subset),
//   Battle Styles, Chilling Reign.
// Adapted exactly from scripts/seed-sv-group-b.mjs; coordinator
// consolidates the SWSH group scripts later — keep the SETS config
// table below as the single place to merge.
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact name match in /sets; full card list incl.
//     secret rares; imageLow = TCGdex high.webp where TCGdex has an
//     image — it has none for the Shiny Vault). Shining Fates is two
//     TCGdex sets ("Shining Fates" swsh4.5, 73 cards, and
//     "Shining Fates Shiny Vault" swsh4.5sv, SV001-SV122) merged
//     into one set here, main cards first, then the vault.
//     Release dates are cross-checked against TCGdex
//     setDetail.releaseDate at runtime.
//   - Card images + pack art + rarity labels: TCGCSV (free mirror of
//     the TCGplayer catalog). Groups (verified against
//     https://tcgcsv.com/tcgplayer/3/groups on 2027-01-01):
//     2701 "SWSH04: Vivid Voltage", 2754 "Shining Fates",
//     2781 "Shining Fates: Shiny Vault", 2765 "SWSH05: Battle
//     Styles", 2807 "SWSH06: Chilling Reign". Cards matched by
//     printed number (extendedData Number, incl. "SV001/SV122")
//     with a name cross-check. Unmatched/ambiguous cards keep
//     image=null (TCGdex imageLow remains the fallback) and are
//     reported — never guessed.
//   - Card ids are '<setId>-<localId>' with zero-padded main-set
//     localIds ("vivid-voltage-001", "shining-fates-SV001").
//   - slotRarity mapping (TCGplayer label -> clean name; see
//     lib/data/swsh/NOTES-group-b.md for the full table + counts):
//     Common/Uncommon/Rare/Holo Rare/Amazing Rare pass through.
//     TCGplayer lumps regular V/VMAX, full arts and alternate arts
//     under "Ultra Rare", so those are split by the suffix
//     TCGplayer itself prints in the product name — "(Full Art)" ->
//     Full Art, "(Alternate Full Art)" -> Alternate Art, no suffix
//     -> Pokémon V / VMAX by card name. "Secret Rare" splits the
//     same way: "(Alternate Art Secret)" -> Alternate Art VMAX;
//     remaining "(Secret)" VMAX and Trainers that also have a
//     Full Art printing are the Rainbow Rares; the rest (gold
//     Pokémon/Trainers/Special Energy) stay Secret Rare. Shiny
//     Vault "Shiny Holo Rare" splits by TCGdex rarity into
//     Shiny Rare / Shiny V / Shiny VMAX, with the two gold
//     Eternatus (TCGdex Secret Rare) as Shiny Secret Rare.
//     Expected per-set slotRarity counts (from the published
//     rarity breakdowns cited in the NOTES) are asserted below
//     and any mismatch is reported as a problem.
//   - Basic Energy: the 8 era-correct Sword & Shield energies,
//     unnumbered "<Type> Energy" products in the TCGCSV
//     "SWSH01: Sword & Shield Base Set" group (2585), products
//     208031-208038 (Card Type "Basic Energy", ©2020; Fairy
//     209565 excluded — discontinued, 8 types only). Same ids
//     as lib/basic-energy.ts.
//   - galleryUrl: '' for all four — no official tcg.pokemon.com
//     gallery URL was verifiable (search-indexed) on 2027-01-01,
//     and the site soft-200s, so nothing is guessed. Same as SV.
//
// Outputs (does not touch app/store/config code):
//   lib/data/swsh/<setId>.json   { set: SetT }
//   public/pack-<setId>.jpg      sealed booster pack art (1000px)
//
// Usage: node scripts/seed-swsh-group-b.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const SETS = [
  {
    id: 'vivid-voltage', name: 'Vivid Voltage', releaseDate: '2020-11-13', galleryUrl: '',
    parts: [{ tcgdexName: 'Vivid Voltage', groupName: 'SWSH04: Vivid Voltage' }],
    expectedSlotCounts: {
      Common: 44, Uncommon: 46, Rare: 33, 'Holo Rare': 19, 'Amazing Rare': 6,
      'Pokémon V': 11, VMAX: 6, 'Full Art': 20, 'Rainbow Rare': 12, 'Secret Rare': 6,
    },
  },
  {
    id: 'shining-fates', name: 'Shining Fates', releaseDate: '2021-02-19', galleryUrl: '',
    parts: [
      { tcgdexName: 'Shining Fates', groupName: 'Shining Fates' },
      { tcgdexName: 'Shining Fates Shiny Vault', groupName: 'Shining Fates: Shiny Vault' },
    ],
    expectedSlotCounts: {
      Common: 18, Uncommon: 13, Rare: 8, 'Holo Rare': 7, 'Amazing Rare': 3,
      'Pokémon V': 8, VMAX: 6, 'Full Art': 9, 'Rainbow Rare': 1,
      'Shiny Rare': 104, 'Shiny V': 9, 'Shiny VMAX': 7, 'Shiny Secret Rare': 2,
    },
  },
  {
    id: 'battle-styles', name: 'Battle Styles', releaseDate: '2021-03-19', galleryUrl: '',
    parts: [{ tcgdexName: 'Battle Styles', groupName: 'SWSH05: Battle Styles' }],
    expectedSlotCounts: {
      Common: 41, Uncommon: 46, Rare: 20, 'Holo Rare': 16,
      'Pokémon V': 12, VMAX: 6, 'Full Art': 18, 'Alternate Art': 4,
      'Alternate Art VMAX': 2, 'Rainbow Rare': 12, 'Secret Rare': 6,
    },
  },
  {
    id: 'chilling-reign', name: 'Chilling Reign', releaseDate: '2021-06-18', galleryUrl: '',
    parts: [{ tcgdexName: 'Chilling Reign', groupName: 'SWSH06: Chilling Reign' }],
    expectedSlotCounts: {
      Common: 43, Uncommon: 46, Rare: 23, 'Holo Rare': 24,
      'Pokémon V': 15, VMAX: 8, 'Full Art': 29, 'Alternate Art': 10,
      'Alternate Art VMAX': 3, 'Rainbow Rare': 20, 'Secret Rare': 12,
    },
  },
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

// Name cross-check normalization: case, accents, curly apostrophes,
// punctuation, parenthetical/bracket suffixes (TCGplayer's
// "(Full Art)" / "(Secret)" / "(035)" disambiguators), TCGplayer's
// trailing " - 001/185" printed-number suffix, gender symbols
// (TCGplayer writes "Nidoran F" for Nidoran♀), and TCGplayer's
// energy symbol letters ("Bubbly W Energy" = Bubbly Water Energy).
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

// Printed number -> match key: "001/185" -> "1", "SV001/SV122" -> "SV1".
const numberKey = (num) => {
  const m = String(num).match(/^(SV)?(\d+)\s*\/\s*(SV)?(\d+)$/i);
  return m ? { key: `${m[1] ? 'SV' : ''}${parseInt(m[2], 10)}`, denominator: parseInt(m[4], 10) } : null;
};
const localIdOf = (raw) => {
  const m = String(raw).match(/^(SV)?(\d+)$/i);
  return m ? `${m[1] ? 'SV' : ''}${String(parseInt(m[2], 10)).padStart(3, '0')}` : String(raw);
};

// TCGplayer rarity label + product-name suffix -> clean slotRarity.
// `fullArtNames` = names with a "(Full Art)" printing in this set
// (their "(Secret)" Trainer printings are the Rainbow Rares).
function slotRarityOf({ tcgRarity, productName, cardName, category, tcgdexRarity, fullArtNames }) {
  const suffix = productName?.match(/\(([^)]*)\)\s*$/)?.[1] ?? null;
  switch (tcgRarity) {
    case 'Common': case 'Uncommon': case 'Rare': case 'Holo Rare': case 'Amazing Rare':
      return tcgRarity;
    case 'Ultra Rare':
      if (suffix === 'Alternate Full Art') return 'Alternate Art';
      if (suffix === 'Full Art') return 'Full Art';
      if (suffix) return null; // unexpected suffix — reported, not guessed
      if (/\bVMAX$/.test(cardName)) return 'VMAX';
      if (/\bV$/.test(cardName)) return 'Pokémon V';
      return null;
    case 'Secret Rare':
      if (suffix === 'Alternate Art Secret') return 'Alternate Art VMAX';
      if (suffix !== 'Secret') return null;
      if (/\bVMAX$/.test(cardName)) return 'Rainbow Rare';
      if (category === 'Trainer' && fullArtNames.has(cardName)) return 'Rainbow Rare';
      return 'Secret Rare'; // gold Pokémon / Trainer / Special Energy
    case 'Shiny Holo Rare': // Shiny Vault; split by TCGdex rarity
      if (tcgdexRarity === 'Shiny rare') return 'Shiny Rare';
      if (tcgdexRarity === 'Shiny rare V') return 'Shiny V';
      if (tcgdexRarity === 'Shiny rare VMAX') return 'Shiny VMAX';
      if (tcgdexRarity === 'Secret Rare') return 'Shiny Secret Rare'; // gold Eternatus V/VMAX
      return null;
    default:
      return null;
  }
}

const tcgdexSets = await getJson('https://api.tcgdex.net/v2/en/sets');
const groups = (await getJson('https://tcgcsv.com/tcgplayer/3/groups')).results;

mkdirSync(join(root, 'lib/data/swsh'), { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];
  const cards = [];
  const unmatched = [];
  const unmapped = [];
  let tcgMatched = 0;
  let packProducts = [];
  let tcgdexId = null;

  for (const part of cfg.parts) {
    // --- TCGdex set (exact name match) ---
    const brief = tcgdexSets.find((s) => s.name === part.tcgdexName);
    if (!brief) { problems.push(`"${part.tcgdexName}" NOT in TCGdex — part skipped, nothing fabricated`); continue; }
    tcgdexId ??= brief.id;
    const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
    const official = setDetail.cardCount?.official;
    console.log(`  TCGdex "${part.tcgdexName}" id=${brief.id} releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${official} cards listed=${setDetail.cards?.length}`);
    if (setDetail.releaseDate !== cfg.releaseDate) problems.push(`releaseDate mismatch: config ${cfg.releaseDate} vs TCGdex ${setDetail.releaseDate} (${part.tcgdexName})`);

    const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

    // --- TCGCSV group (exact group name) ---
    const group = groups.find((g) => g.name === part.groupName);
    let products = [];
    if (!group) problems.push(`group "${part.groupName}" NOT in TCGCSV — no TCGplayer images/pack art for this part`);
    else {
      products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
      console.log(`  TCGCSV group ${group.groupId} "${group.name}" publishedOn=${group.publishedOn} products=${products.length}`);
      if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
        problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate} (${part.groupName})`);
      }
    }
    packProducts = packProducts.concat(products);

    // Numbered products by printed number; duplicates = ambiguous.
    const byNumber = new Map();
    for (const p of products) {
      const num = extOf(p).Number;
      if (!num) continue;
      const parsed = numberKey(num);
      if (!parsed) { problems.push(`unparseable Number "${num}" on product ${p.productId} ${p.name}`); continue; }
      if (parsed.denominator !== official) problems.push(`denominator ${num} != official ${official} (${p.name})`);
      if (!byNumber.has(parsed.key)) byNumber.set(parsed.key, []);
      byNumber.get(parsed.key).push(p);
    }

    // Names with a Full Art printing (for the Rainbow Trainer rule).
    const fullArtNames = new Set(
      products.filter((p) => /\(Full Art\)\s*$/.test(p.name)).map((p) => p.name.replace(/\s*\([^)]*\)\s*$/, '')),
    );

    // --- Build cards for this part ---
    const partCards = details.map((c) => {
      const localId = localIdOf(c.localId);
      const card = {
        id: `${cfg.id}-${localId}`,
        localId,
        name: c.name,
        rarity: null,
        slotRarity: 'Unknown',
        category: c.category ?? null,
        types: c.types ?? [],
        illustrator: c.illustrator ?? null,
        hp: c.hp ?? null,
        stage: c.stage ?? null,
        image: null,
        imageLow: c.image ? `${c.image}/high.webp` : null,
      };
      const candidates = byNumber.get(numberKey(`${c.localId}/${official}`)?.key) ?? [];
      if (candidates.length === 1) {
        const p = candidates[0];
        if (normName(p.name) === normName(card.name)) {
          card.image = tcgImg(p.productId);
          tcgMatched++;
          const slot = slotRarityOf({
            tcgRarity: extOf(p).Rarity, productName: p.name, cardName: card.name,
            category: card.category, tcgdexRarity: c.rarity ?? null, fullArtNames,
          });
          if (slot) { card.rarity = slot; card.slotRarity = slot; }
          else unmapped.push(`${localId} ${card.name} (TCGplayer rarity "${extOf(p).Rarity}", product "${p.name}", TCGdex rarity "${c.rarity}")`);
        } else {
          unmatched.push(`${localId} ${card.name} (name mismatch vs TCGplayer "${p.name}")`);
        }
      } else if (candidates.length === 0) {
        unmatched.push(`${localId} ${card.name} (no TCGplayer product with that number)`);
      } else {
        unmatched.push(`${localId} ${card.name} (ambiguous: ${candidates.length} products ${candidates.map((p) => p.productId).join(',')})`);
      }
      return card;
    });
    partCards.sort((a, b) => a.localId.localeCompare(b.localId, undefined, { numeric: true }));
    cards.push(...partCards);
  }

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
  const packCandidates = packProducts.filter((p) => /booster pack/i.test(p.name) && !extOf(p).Number);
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
    tcgdexId,
    name: cfg.name,
    releaseDate: cfg.releaseDate,
    galleryUrl: cfg.galleryUrl,
    logo: null,
    symbol: null,
    packArt: `/pack-${cfg.id}.jpg`,
    published: true,
    cards: [...cards, ...energyCards],
  };
  const outPath = join(root, 'lib/data/swsh', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const byRarity = {};
  for (const c of cards) byRarity[c.slotRarity] = (byRarity[c.slotRarity] ?? 0) + 1;
  const countMismatches = [];
  for (const [rarity, expected] of Object.entries(cfg.expectedSlotCounts)) {
    if ((byRarity[rarity] ?? 0) !== expected) countMismatches.push(`${rarity}: got ${byRarity[rarity] ?? 0}, expected ${expected}`);
  }
  for (const rarity of Object.keys(byRarity)) {
    if (!(rarity in cfg.expectedSlotCounts)) countMismatches.push(`${rarity}: got ${byRarity[rarity]}, expected 0`);
  }
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n) => `${((100 * n) / cards.length).toFixed(1)}%`;
  console.log(`  cards: generated=${cards.length} (+8 energy = ${set.cards.length})`);
  console.log(`  slotRarity counts: ${JSON.stringify(byRarity)}`);
  console.log(`  image coverage (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched)}), fallback-only ${fallbackOnly} (${pct(fallbackOnly)}), none ${noImage} (${pct(noImage)})`);
  if (countMismatches.length) console.log(`  SLOT COUNT MISMATCHES: ${countMismatches.join(' | ')}`);
  if (unmapped.length) console.log(`  UNMAPPED slotRarities (${unmapped.length}): ${unmapped.join(' | ')}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.slice(0, 10).map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  const dupIds = cards.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (dupIds.length) console.log(`  DUPLICATE card ids: ${dupIds.join(', ')}`);
  console.log(`  file: lib/data/swsh/${cfg.id}.json ${statSync(outPath).size} bytes`);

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
