// Seed data for the full Scarlet & Violet era (16 sets, chronological):
//   Scarlet & Violet, Paldea Evolved, Obsidian Flames, 151,
//   Paradox Rift, Paldean Fates, Temporal Forces, Twilight Masquerade,
//   Shrouded Fable, Stellar Crown, Surging Sparks,
//   Prismatic Evolutions, Journey Together, Destined Rivals,
//   Black Bolt, White Flare.
//
// The per-group scripts (seed-sv-group-{a,b,c,d}.mjs) hold the actual
// seeding logic, adapted from seed-mega-sets.mjs: TCGdex metadata,
// TCGCSV/TCGplayer images matched by printed number + name (zero
// guessed), real booster pack art, 8 Basic Energy (SVE era scans) per
// set, plus era specifics — 151 Cosmos Holo Energy (SVE group),
// Paldean Fates Shiny rarities, ACE SPEC Rare, and Poké Ball /
// Master Ball Pattern variants as distinct cards in Prismatic
// Evolutions and Black Bolt/White Flare (BB/WF pattern scans are
// largely missing on TCGplayer's CDN; those cards get image=null
// with the base card scan as imageLow fallback — re-running fills
// them in if TCGplayer uploads them).
//
// Per-set research (counts, image coverage, odds studies, god packs)
// is in lib/data/sv/NOTES-group-{a,b,c,d}.md. Pack odds/configs live
// in lib/pack-config.ts (svPackConfig).
//
// Outputs: lib/data/sv/<setId>.json, public/pack-<setId>.jpg
// Usage: node scripts/seed-sv-sets.mjs [a|b|c|d ...]  (default: all)
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const groups = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c', 'd'];
for (const g of groups) {
  if (!['a', 'b', 'c', 'd'].includes(g)) {
    console.error(`Unknown group "${g}" (expected a, b, c or d)`);
    process.exit(1);
  }
  console.log(`\n########## SV group ${g} ##########`);
  const r = spawnSync(process.execPath, [join(here, `seed-sv-group-${g}.mjs`)], { stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`Group ${g} failed with exit code ${r.status}`);
    process.exit(r.status ?? 1);
  }
}
console.log('\nAll SV groups done.');
