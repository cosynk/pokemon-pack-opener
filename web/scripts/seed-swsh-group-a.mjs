// Seed data for Sword & Shield group A (4 sets):
//   Sword & Shield (base), Rebel Clash, Darkness Ablaze,
//   Champion's Path (special set; packs only in collections/ETBs).
// Coordinator note: one parallel group; consolidate SETS below into
// a seed-swsh-sets.mjs with the other SWSH groups if desired.
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (set found by exact tcgdexName match in /sets; full card list
//     incl. secret rares; imageLow = TCGdex high.webp).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Group found by exact tcgcsvName match after the
//     "SWSHxx: " prefix (Champion's Path group has no prefix);
//     cards matched by printed number (extendedData Number) with a
//     name cross-check. Unmatched / ambiguous cards keep image=null
//     (TCGdex imageLow remains the fallback) and are reported —
//     never guessed. Reverse-holo printings are NOT separate
//     TCGplayer products in these groups, so no card is duplicated
//     for reverse holos (SV/Mega pattern).
//   - Rarity / slotRarity: TCGplayer's labels in these groups are
//     coarse (Common / Uncommon / Rare / Holo Rare / Ultra Rare /
//     Secret Rare — "Ultra Rare" covers Pokémon V, VMAX and full
//     arts; "Secret Rare" covers rainbow rares and gold/shiny
//     secrets), so the finer TCGdex rarity drives slotRarity:
//       Common -> Common            Uncommon -> Uncommon
//       Rare -> Rare                Holo Rare -> Holo Rare
//       Holo Rare V -> Pokémon V    Holo Rare VMAX -> VMAX
//       Ultra Rare -> Full Art      (full-art V / Supporter)
//       Secret Rare -> Rainbow Rare or Secret Rare (split below)
//     Rainbow/secret split: TCGdex lumps both as "Secret Rare".
//     In group A the split is deterministic and count-verified
//     against the known rainbow/gold counts (8/6, 11/6, 7/5, 5/2):
//     a secret-numbered card is Rainbow Rare iff it is a VMAX or a
//     Supporter; gold Pokémon / Items / Tools / Special Energy and
//     Champion's Path's shiny Charizard V are Secret Rare. This
//     rule is group-A-specific (later SWSH alt arts break it) —
//     see NOTES-group-a.md.
//     TCGdex anomaly corrected: Sword & Shield base Cinderace
//     034/035 are labeled "Holo Rare VMAX" by TCGdex but are plain
//     Holo Rares (TCGplayer rarity "Holo Rare", stage Stage2, no
//     VMAX in the name). Guard: "Holo Rare VMAX" with stage !=
//     "VMAX" is treated as Holo Rare and reported.
//   - Basic Energy: the 8 standard Mega Evolution energies, same
//     verified TCGplayer product ids as lib/basic-energy.ts
//     (MEE group, products 656263-656270), for consistency with
//     the SV/Mega sets. Era energy products exist only in the
//     Sword & Shield base group (unnumbered "<Type> Energy",
//     products 208031-208038, plus Fairy Energy 209565 — Fairy
//     was still in packs for the base set) — noted, not used.
//   - galleryUrl: no official tcg.pokemon.com card gallery for
//     these four 2020 sets was verifiable via search on
//     2027-01-01, so all four stay '' (not guessed from the URL
//     pattern; same convention as SV group A). Champion's Path's
//     official expansion page is
//     https://www.pokemon.com/us/pokemon-tcg/champions-path
//     (not a card gallery, so not used as galleryUrl).
//
// Card ids: '<setId>-<localId>' with localId zero-padded to 3
// (printed numbering, e.g. sword-shield-001); TCGdex's own id
// (swsh1-1) is not used. Energy ids '<setId>-energy-<type>'.
//
// Outputs (does not touch app/store/config code):
//   lib/data/swsh/<setId>.json  { set: SetT }
//   public/pack-<setId>.jpg     sealed booster pack art (1000px)
//
// Usage: node scripts/seed-swsh-group-a.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

// id = app set id; name = display name; tcgdexName = exact TCGdex
// set name; tcgcsvName = exact TCGCSV group name after the
// "SWSHxx: " prefix. Verified 2027-01-01 against both APIs.
const SETS = [
  {
    id: 'sword-shield', name: 'Sword & Shield',
    tcgdexName: 'Sword & Shield', tcgcsvName: 'Sword & Shield Base Set',
    releaseDate: '2020-02-07', galleryUrl: '',
  },
  {
    id: 'rebel-clash', name: 'Rebel Clash',
    tcgdexName: 'Rebel Clash', tcgcsvName: 'Rebel Clash',
    releaseDate: '2020-05-01', galleryUrl: '',
  },
  {
    id: 'darkness-ablaze', name: 'Darkness Ablaze',
    tcgdexName: 'Darkness Ablaze', tcgcsvName: 'Darkness Ablaze',
    releaseDate: '2020-08-14', galleryUrl: '',
  },
  {
    id: 'champions-path', name: "Champion's Path",
    tcgdexName: "Champion's Path", tcgcsvName: "Champion's Path",
    releaseDate: '2020-09-25', galleryUrl: '',
  },
];

// TCGdex rarity -> clean slotRarity. "Secret Rare" is split by
// secretSlotRarity() below; anything unmapped is reported.
const SLOT_RARITY = new Map([
  ['Common', 'Common'],
  ['Uncommon', 'Uncommon'],
  ['Rare', 'Rare'],
  ['Holo Rare', 'Holo Rare'],
  ['Holo Rare V', 'Pokémon V'],
  ['Holo Rare VMAX', 'VMAX'],
  ['Ultra Rare', 'Full Art'],
]);

// Expected coarse TCGplayer label per slotRarity, for cross-check.
const TCGPLAYER_LABEL = {
  Common: 'Common', Uncommon: 'Uncommon', Rare: 'Rare',
  'Holo Rare': 'Holo Rare', 'Pokémon V': 'Ultra Rare',
  VMAX: 'Ultra Rare', 'Full Art': 'Ultra Rare',
  'Rainbow Rare': 'Secret Rare', 'Secret Rare': 'Secret Rare',
};

// Rainbow vs gold/shiny secret split (group A only, see header).
function secretSlotRarity(c) {
  return (c.stage === 'VMAX' || c.trainerType === 'Supporter')
    ? 'Rainbow Rare' : 'Secret Rare';
}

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
// "Cinderace (034)", "Lapras VMAX (Secret)", "Professor's Research
// [Professor Magnolia] (Secret)"), TCGplayer's trailing
// printed-number suffix, gender symbols, and TCGplayer's energy
// symbol letters ("Horror P Energy" = Horror Psychic Energy).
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

mkdirSync(join(root, 'lib/data/swsh'), { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];

  // --- TCGdex set (exact name match) ---
  const brief = tcgdexSets.find((s) => s.name === cfg.tcgdexName);
  if (!brief) { console.log(`  !! NOT in TCGdex — skipped, nothing fabricated`); continue; }
  const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
  const official = setDetail.cardCount?.official;
  console.log(`  TCGdex id=${brief.id} name="${brief.name}" releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${official} reverse=${setDetail.cardCount?.reverse} cards listed=${setDetail.cards?.length}`);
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

  // Era Basic Energy products in-group (unnumbered; logged, not used).
  const eraEnergy = products.filter((p) => /^(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(p.name) && !extOf(p).Number);
  if (eraEnergy.length) {
    console.log(`  era Basic Energy products in group (not used): ${eraEnergy.map((p) => `${p.productId} "${p.name}"`).join(', ')}`);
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
  const corrections = [];
  let tcgMatched = 0;
  const cards = details.map((c) => {
    const localId = String(c.localId).padStart(3, '0');
    let rawRarity = c.rarity ?? null;
    // TCGdex anomaly guard (Cinderace 034/035 in base set).
    if (rawRarity === 'Holo Rare VMAX' && c.stage !== 'VMAX') {
      corrections.push(`${localId} ${c.name}: TCGdex "Holo Rare VMAX" but stage=${c.stage} -> Holo Rare`);
      rawRarity = 'Holo Rare';
    }
    let slotRarity;
    let rarity = rawRarity;
    if (rawRarity === 'Secret Rare') {
      slotRarity = secretSlotRarity(c);
      rarity = slotRarity; // official designation; TCGdex lumps both
    } else {
      slotRarity = SLOT_RARITY.get(rawRarity) ?? null;
      if (!slotRarity) {
        unmappedRarities.set(String(rawRarity), (unmappedRarities.get(String(rawRarity)) ?? 0) + 1);
        slotRarity = rawRarity ?? 'Unknown';
      }
    }
    const card = {
      id: `${cfg.id}-${localId}`,
      localId,
      name: c.name,
      rarity,
      slotRarity,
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
        const expected = TCGPLAYER_LABEL[slotRarity];
        if (tcgRarity && expected && tcgRarity !== expected) {
          rarityDisagreements.push(`${card.localId} ${card.name}: slotRarity "${slotRarity}" expects TCGplayer "${expected}", got "${tcgRarity}"`);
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
  const packCandidates = products.filter((p) => /booster pack/i.test(p.name) && !extOf(p).Number && !/code card/i.test(p.name));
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
  const outPath = join(root, 'lib/data/swsh', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const byRarity = {};
  for (const c of cards) byRarity[c.slotRarity] = (byRarity[c.slotRarity] ?? 0) + 1;
  const secretCount = cards.filter((c) => parseInt(c.localId, 10) > official).length;
  const fallbackOnly = cards.filter((c) => !c.image && c.imageLow).length;
  const noImage = cards.filter((c) => !c.image && !c.imageLow).length;
  const pct = (n) => `${((100 * n) / cards.length).toFixed(1)}%`;
  console.log(`  cards: TCGdex listed=${setDetail.cards?.length} generated=${cards.length} (official ${official} + secret ${secretCount}) +8 energy = ${set.cards.length}`);
  console.log(`  slotRarity counts: ${JSON.stringify(byRarity)}`);
  const energyInSet = cards.filter((c) => c.category === 'Energy');
  console.log(`  Energy-category cards inside TCGdex set list (${energyInSet.length}): ${energyInSet.map((c) => `${c.localId} ${c.name} [${c.slotRarity}]`).join(' | ')}`);
  console.log(`  image coverage (excl energy): TCGplayer ${tcgMatched} (${pct(tcgMatched)}), fallback-only ${fallbackOnly} (${pct(fallbackOnly)}), none ${noImage} (${pct(noImage)})`);
  if (corrections.length) console.log(`  rarity corrections: ${corrections.join(' | ')}`);
  if (unmappedRarities.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmappedRarities))}`);
  if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
  if (rarityDisagreements.length) console.log(`  rarity disagreements vs TCGplayer (${rarityDisagreements.length}): ${rarityDisagreements.join(' | ')}`);
  const missingMeta = cards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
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
