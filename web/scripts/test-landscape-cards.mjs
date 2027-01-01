// Landscape card (BREAK/LEGEND) detection tests.
// Run: node scripts/test-landscape-cards.mjs
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'landscape-test-'));
const src = readFileSync(join(root, 'lib/types.ts'), 'utf8');
const { outputText } = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const file = join(tmp, 'types.mjs');
writeFileSync(file, outputText);
const { isLandscapeCard, cardAspectRatio, cardBorderRadius } = await import(pathToFileURL(file).href);

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? 'ok' : 'FAIL'} - ${name}`); };

check('Greninja BREAK landscape', isLandscapeCard({ name: 'Greninja BREAK', stage: 'BREAK' }));
check('LEGEND half landscape', isLandscapeCard({ name: 'Darkrai & Cresselia LEGEND', stage: 'Basic' }));
check('stage-only BREAK', isLandscapeCard({ name: 'Whatever', stage: 'BREAK' }));
check('normal card portrait', !isLandscapeCard({ name: 'Pikachu', stage: 'Basic' }));
check('no substring false positive', !isLandscapeCard({ name: 'Breakdancer', stage: 'Basic' }));
check('landscape aspect 88/63', cardAspectRatio({ name: 'Greninja BREAK', stage: null }) === '88 / 63');
check('portrait aspect 63/88', cardAspectRatio({ name: 'Pikachu', stage: null }) === '63 / 88');
check('landscape radius swapped', cardBorderRadius({ name: 'X LEGEND', stage: null }) === '3.4% / 4.8%');

// Scan all seeded sets: exactly the 3 known Classic Collection cards.
const files = ['lib/data/sets.json',
  ...readdirSync(join(root, 'lib/data/mega')).filter((f) => f.endsWith('.json')).map((f) => `lib/data/mega/${f}`)];
const found = [];
for (const f of files) {
  const d = JSON.parse(readFileSync(join(root, f), 'utf8'));
  for (const set of d.sets ?? [d.set]) {
    for (const c of set.cards) if (isLandscapeCard(c)) found.push(`${set.id}:${c.id}`);
  }
}
check(`seed scan finds exactly 3 landscape cards (${found.join(', ')})`,
  found.length === 3 && found.every((x) => x.startsWith('30th-celebration:30th-c-')));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
