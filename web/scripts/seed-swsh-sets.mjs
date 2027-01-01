// Regenerate all Sword & Shield era seed data (17 sets) by running the
// four group seed scripts. Each group script is independently rerunnable.
// Run: node scripts/seed-swsh-sets.mjs
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
for (const g of ['a', 'b', 'c', 'd']) {
  console.log(`\n=== seed-swsh-group-${g} ===`);
  execFileSync(process.execPath, [join(here, `seed-swsh-group-${g}.mjs`)], { stdio: 'inherit' });
}
