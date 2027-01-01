// Seed data for Sword & Shield group C:
//   Evolving Skies, Celebrations (+ Classic Collection subset),
//   Fusion Strike, Brilliant Stars (+ Trainer Gallery subset).
//
// Sources (real data only, nothing invented):
//   - Card metadata: TCGdex API https://api.tcgdex.net/v2/en
//     (sets found by exact name match in /sets; full card lists incl.
//     secret rares and the cel25cc / swsh9tg subsets; imageLow =
//     TCGdex high.webp where TCGdex has an image).
//   - Card images + pack art: TCGCSV (free mirror of the TCGplayer
//     catalog). Groups found by exact group name; cards matched by
//     printed number (extendedData Number "x/y", "TGxx/TG30" for the
//     Trainer Gallery) with a name cross-check. Classic Collection
//     cards keep their ORIGINAL printed numbers (e.g. Charizard
//     4/102), so they are matched by unique normalized name and the
//     printed number is reported. Unmatched/ambiguous cards keep
//     image=null and are reported — never guessed. Reverse-holo
//     printings are not separate TCGplayer products here, so no
//     reverse duplicates are created.
//   - Basic Energy: the 8 standard Mega Evolution energies, same
//     verified TCGplayer product ids as seed-mega-sets.mjs /
//     seed-sv-group-c.mjs (MEE group, products 656263-656270).
//     Appended to all four sets for collection consistency, incl.
//     Celebrations (whose real packs contain no Energy — the cards
//     simply go unused unless a pack config references them).
//   - galleryUrl: '' for all four — no official
//     tcg.pokemon.com/en-us/galleries/<slug>/ URL could be verified
//     from search indexing on 2027-01-01, so none is guessed.
//     See lib/data/swsh/NOTES-group-c.md for odds research.
//
// slotRarity mapping (clean pools; rarity field = slotRarity):
//   TCGdex Common/Uncommon/Rare/Holo Rare -> same
//   Holo Rare V -> Pokémon V, Holo Rare VMAX -> VMAX,
//   Holo Rare VSTAR -> VSTAR
//   Ultra Rare -> Full Art, except the documented alternate-art
//     numbers below -> Alternate Art
//   Secret Rare -> Rainbow Rare, except alternate-art VMAX numbers
//     -> Alternate Art and gold numbers -> Secret Rare
//   Trainer Gallery subset -> Trainer Gallery (all TG01-TG30)
//   Classic Collection subset -> Classic Collection (all 25)
// Alternate-art / gold number lists are explicit per set (sources in
// NOTES-group-c.md) and the resulting pool counts are asserted
// against the TCGplayer subrarity counts from its pull-rate studies
// (e.g. Evolving Skies Full Art 27 / Alt V 11 / Alt VMAX 6 /
// Rainbow 16 / Gold 12). Celebrations keeps its Rare (12) and
// Holo Rare (5) pools separate: every main-set card is holofoil,
// but the two pools pull at different per-card rates.
//
// Outputs (does not touch app/store/config code):
//   lib/data/swsh/<setId>.json  { set: SetT }
//   public/pack-<setId>.jpg     sealed booster pack art (1000px)
//
// Usage: node scripts/seed-swsh-group-c.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const headers = { 'User-Agent': 'pokemon-pack-opener/1.0.0' }; // TCGCSV requires an identifying UA

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const SETS = [
  {
    id: 'evolving-skies', name: 'Evolving Skies', releaseDate: '2021-08-27', galleryUrl: '',
    parts: [{ tcgdexName: 'Evolving Skies', groupName: 'SWSH07: Evolving Skies', expectedTotal: 237, official: 203 }],
    // Alt-art V: 167,175,180,182,184,186,189,192,194,196,198 (11)
    // Alt-art VMAX (secret): 205,209,212,215,218,220 (6); gold: 226-237 (12)
    altArt: [167, 175, 180, 182, 184, 186, 189, 192, 194, 196, 198, 205, 209, 212, 215, 218, 220],
    gold: range(226, 237),
    expectedSlots: { Common: 42, Uncommon: 51, Rare: 19, 'Holo Rare': 20, 'Pokémon V': 18, VMAX: 15, 'Full Art': 27, 'Alternate Art': 17, 'Rainbow Rare': 16, 'Secret Rare': 12 },
  },
  {
    id: 'celebrations', name: 'Celebrations', releaseDate: '2021-10-08', galleryUrl: '',
    parts: [
      { tcgdexName: 'Celebrations', groupName: 'Celebrations', expectedTotal: 25, official: 25 },
      { tcgdexName: 'Celebrations Classic Collection', groupName: 'Celebrations: Classic Collection', expectedTotal: 25, official: 25, subset: 'Classic Collection', matchByName: true },
    ],
    altArt: [], gold: [25], // 25/25 Mew is the gold secret rare
    expectedSlots: { Rare: 12, 'Holo Rare': 5, 'Pokémon V': 4, VMAX: 2, 'Full Art': 1, 'Secret Rare': 1, 'Classic Collection': 25 },
  },
  {
    id: 'fusion-strike', name: 'Fusion Strike', releaseDate: '2021-11-12', galleryUrl: '',
    parts: [{ tcgdexName: 'Fusion Strike', groupName: 'SWSH08: Fusion Strike', expectedTotal: 284, official: 264 }],
    // Alt-art V: 245,251,252,255,257 (5); alt-art VMAX: 266,269,270,271 (4); gold: 280-284 (5)
    altArt: [245, 251, 252, 255, 257, 266, 269, 270, 271],
    gold: range(280, 284),
    expectedSlots: { Common: 89, Uncommon: 83, Rare: 32, 'Holo Rare': 13, 'Pokémon V': 19, VMAX: 8, 'Full Art': 15, 'Alternate Art': 9, 'Rainbow Rare': 11, 'Secret Rare': 5 },
  },
  {
    id: 'brilliant-stars', name: 'Brilliant Stars', releaseDate: '2022-02-25', galleryUrl: '',
    parts: [
      { tcgdexName: 'Brilliant Stars', groupName: 'SWSH09: Brilliant Stars', expectedTotal: 186, official: 172 },
      { tcgdexName: 'Brilliant Stars Trainer Gallery', groupName: 'SWSH09: Brilliant Stars Trainer Gallery', expectedTotal: 30, official: 30, subset: 'Trainer Gallery', tgNumbers: true },
    ],
    // Alt-art V: 154,156,162,166 (4); no alt-art VMAX; gold: 181-186 (6)
    altArt: [154, 156, 162, 166],
    gold: range(181, 186),
    expectedSlots: { Common: 42, Uncommon: 46, Rare: 26, 'Holo Rare': 10, 'Pokémon V': 20, VMAX: 3, VSTAR: 4, 'Full Art': 17, 'Alternate Art': 4, 'Rainbow Rare': 8, 'Secret Rare': 6, 'Trainer Gallery': 30 },
  },
];

function slotRarityFor(cfg, part, detail) {
  if (part.subset) return part.subset;
  const n = parseInt(detail.localId, 10);
  switch (detail.rarity) {
    case 'Common': case 'Uncommon': case 'Rare': case 'Holo Rare': return detail.rarity;
    case 'Holo Rare V': return 'Pokémon V';
    case 'Holo Rare VMAX': return 'VMAX';
    case 'Holo Rare VSTAR': return 'VSTAR';
    case 'Ultra Rare': return cfg.altArt.includes(n) ? 'Alternate Art' : 'Full Art';
    case 'Secret Rare':
      if (cfg.altArt.includes(n)) return 'Alternate Art';
      return cfg.gold.includes(n) ? 'Secret Rare' : 'Rainbow Rare';
    default: return null;
  }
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

// Name cross-check normalization (same as seed-sv-group-c.mjs, plus
// ☆/★ -> "star" for Umbreon ☆ vs TCGplayer "Umbreon Star").
const ENERGY_LETTERS = { g: 'grass', r: 'fire', w: 'water', l: 'lightning', p: 'psychic', f: 'fighting', d: 'darkness', m: 'metal', c: 'colorless' };
const normName = (s) => (s ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[’‘]/g, "'")
  .replace(/[☆★]/g, ' star ')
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

mkdirSync(join(root, 'lib/data/swsh'), { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

for (const cfg of SETS) {
  console.log(`\n=== ${cfg.name} (${cfg.id}) ===`);
  const problems = [];
  const allCards = [];
  let mainProducts = [];
  let tcgdexId = null;

  for (const part of cfg.parts) {
    const brief = tcgdexSets.find((s) => s.name === part.tcgdexName);
    if (!brief) { problems.push(`TCGdex set "${part.tcgdexName}" not found — part skipped, nothing fabricated`); continue; }
    if (!part.subset) tcgdexId = brief.id;
    const setDetail = await getJson(`https://api.tcgdex.net/v2/en/sets/${brief.id}`);
    console.log(`  TCGdex ${brief.id} "${part.tcgdexName}" releaseDate=${setDetail.releaseDate} cardCount total=${setDetail.cardCount?.total} official=${setDetail.cardCount?.official} cards listed=${setDetail.cards?.length}`);
    if (setDetail.releaseDate !== cfg.releaseDate) problems.push(`releaseDate mismatch (${part.tcgdexName}): config ${cfg.releaseDate} vs TCGdex ${setDetail.releaseDate}`);
    if (setDetail.cardCount?.total !== part.expectedTotal) problems.push(`TCGdex total ${setDetail.cardCount?.total} != expected ${part.expectedTotal} (${part.tcgdexName})`);
    if (setDetail.cardCount?.official !== part.official) problems.push(`TCGdex official ${setDetail.cardCount?.official} != expected ${part.official} (${part.tcgdexName})`);

    const details = await mapPool(setDetail.cards ?? [], 8, (c) => getJson(`https://api.tcgdex.net/v2/en/cards/${c.id}`));

    const group = groups.find((g) => g.name === part.groupName);
    let products = [];
    if (!group) problems.push(`TCGCSV group "${part.groupName}" not found — no TCGplayer images`);
    else {
      products = (await getJson(`https://tcgcsv.com/tcgplayer/3/${group.groupId}/products`)).results;
      console.log(`  TCGCSV group ${group.groupId} "${group.name}" abbreviation=${group.abbreviation} publishedOn=${group.publishedOn} products=${products.length}`);
      if (group.publishedOn && !group.publishedOn.startsWith(cfg.releaseDate)) {
        problems.push(`TCGCSV publishedOn ${group.publishedOn} != releaseDate ${cfg.releaseDate} (${part.groupName})`);
      }
    }
    if (!part.subset) mainProducts = products;

    // Index numbered products. Main/TG: by printed numerator.
    // Classic Collection: by normalized name (original numbering).
    const byKey = new Map();
    const nonSetNumbered = [];
    for (const p of products) {
      const num = extOf(p).Number;
      if (!num) continue;
      if (part.matchByName) {
        const key = normName(p.name);
        if (!byKey.has(key)) byKey.set(key, []);
        byKey.get(key).push(p);
        continue;
      }
      const m = part.tgNumbers
        ? String(num).match(/^TG(\d+)\s*\/\s*TG(\d+)$/)
        : String(num).match(/^(\d+)\s*\/\s*(\d+)$/);
      if (!m) { nonSetNumbered.push(`${p.productId} "${p.name}" Number="${num}"`); continue; }
      if (parseInt(m[2], 10) !== part.official) problems.push(`denominator ${num} != official ${part.official} (${p.name})`);
      const key = parseInt(m[1], 10);
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(p);
    }
    if (nonSetNumbered.length) console.log(`  non-set numbered products excluded (${nonSetNumbered.length}): ${nonSetNumbered.join(' | ')}`);

    const unmatched = [];
    const unmapped = new Map();
    let matched = 0;
    const cards = details.map((c) => {
      const slot = slotRarityFor(cfg, part, c);
      if (!slot) unmapped.set(String(c.rarity), (unmapped.get(String(c.rarity)) ?? 0) + 1);
      const card = {
        id: c.id,
        localId: String(c.localId),
        name: c.name,
        rarity: slot ?? c.rarity ?? null,
        slotRarity: slot ?? 'Unknown',
        category: c.category ?? null,
        types: c.types ?? [],
        illustrator: c.illustrator ?? null,
        hp: c.hp ?? null,
        stage: c.stage ?? null,
        image: null,
        imageLow: c.image ? `${c.image}/high.webp` : null,
      };
      const key = part.matchByName ? normName(card.name) : parseInt(card.localId.replace(/^TG/i, ''), 10);
      const candidates = byKey.get(key) ?? [];
      if (candidates.length === 1) {
        const p = candidates[0];
        if (normName(p.name) === normName(card.name)) {
          card.image = tcgImg(p.productId);
          if (!card.imageLow) card.imageLow = card.image; // subsets TCGdex has no image for
          matched++;
          if (part.matchByName) console.log(`    CC ${card.localId} ${card.name} = printed ${extOf(p).Number} (product ${p.productId} "${p.name}")`);
        } else {
          unmatched.push(`${card.localId} ${card.name} (name mismatch vs TCGplayer "${p.name}")`);
        }
      } else if (candidates.length === 0) {
        unmatched.push(`${card.localId} ${card.name} (no TCGplayer product for key ${key})`);
      } else {
        unmatched.push(`${card.localId} ${card.name} (ambiguous: ${candidates.length} products ${candidates.map((p) => p.productId).join(',')})`);
      }
      return card;
    });
    // Main set by number, then subset in its own numbering order.
    cards.sort((a, b) => parseInt(a.localId.replace(/\D/g, ''), 10) - parseInt(b.localId.replace(/\D/g, ''), 10));
    allCards.push(...cards);

    const pct = cards.length ? ((100 * matched) / cards.length).toFixed(1) : '0';
    console.log(`  part "${part.tcgdexName}": cards=${cards.length} TCGplayer images ${matched} (${pct}%), fallback-only ${cards.filter((c) => !c.image && c.imageLow).length}, none ${cards.filter((c) => !c.image && !c.imageLow).length}`);
    if (unmapped.size) console.log(`  UNMAPPED rarities: ${JSON.stringify(Object.fromEntries(unmapped))}`);
    if (unmatched.length) console.log(`  unmatched (${unmatched.length}): ${unmatched.join(' | ')}`);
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
  const packCandidates = mainProducts.filter((p) => /booster pack/i.test(p.name) && !extOf(p).Number);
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
  } else problems.push('no Booster Pack product in main TCGCSV group');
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
    cards: [...allCards, ...energyCards],
  };
  const outPath = join(root, 'lib/data/swsh', `${cfg.id}.json`);
  writeFileSync(outPath, JSON.stringify({ set }, null, 1) + '\n');

  // --- Validation report ---
  const bySlot = {};
  for (const c of allCards) bySlot[c.slotRarity] = (bySlot[c.slotRarity] ?? 0) + 1;
  console.log(`  cards: base+subset=${allCards.length} (+8 energy = ${set.cards.length} total)`);
  console.log(`  slotRarity counts: ${JSON.stringify(bySlot)}`);
  for (const [slot, expected] of Object.entries(cfg.expectedSlots)) {
    if (bySlot[slot] !== expected) problems.push(`slotRarity "${slot}" count ${bySlot[slot] ?? 0} != expected ${expected}`);
  }
  for (const slot of Object.keys(bySlot)) {
    if (!(slot in cfg.expectedSlots)) problems.push(`unexpected slotRarity "${slot}" (${bySlot[slot]} cards)`);
  }
  const withImg = allCards.filter((c) => c.image).length;
  console.log(`  image coverage (excl energy): TCGplayer ${withImg}/${allCards.length} (${((100 * withImg) / allCards.length).toFixed(1)}%), fallback-only ${allCards.filter((c) => !c.image && c.imageLow).length}, none ${allCards.filter((c) => !c.image && !c.imageLow).length}`);
  const missingMeta = allCards.filter((c) => !c.category || (c.category === 'Pokemon' && (!c.types.length || c.hp == null || !c.stage)));
  if (missingMeta.length) console.log(`  cards missing category/types/hp/stage (${missingMeta.length}): ${missingMeta.map((c) => `${c.localId} ${c.name} [${c.category}]`).join(' | ')}`);
  const ids = set.cards.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('duplicate card ids in output');
  console.log(`  file: lib/data/swsh/${cfg.id}.json ${statSync(outPath).size} bytes`);

  const picks = [allCards[0], allCards[Math.floor(allCards.length / 2)], allCards[allCards.length - 1]].filter((c) => c?.image);
  for (const c of picks) {
    let status;
    try { status = (await fetch(c.image, { method: 'HEAD', headers })).status; }
    catch (e) { status = `ERR ${e.message}`; }
    console.log(`  spot-check ${c.localId} ${c.name}: HEAD ${status} ${c.image}`);
  }
  if (problems.length) console.log(`  PROBLEMS: ${problems.join(' | ')}`);
}
console.log('\nDone.');
