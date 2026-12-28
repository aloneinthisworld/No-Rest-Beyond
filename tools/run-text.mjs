// Checks every line that is spoken, and writes all of them into one file to read.
// Run: npm run text, or npm run text -- another/file.md
// The file stays out of the public repository: the folder private is never uploaded.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { runnerImport } from 'vite';

const file = process.argv[2] ?? 'private/script.md';
const { module } = await runnerImport('./tools/text.ts');
const { module: data } = await runnerImport('./src/data/zones.ts');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, module.script(data.ZONES));
const mistakes = module.checkTalks();
console.log(mistakes.length === 0 ? 'No mistakes.' : mistakes.join('\n'));
const long = module.longWords();
if (long.length > 0) console.log(`Long words, for a second look: ${long.join(', ')}`);
console.log(`All words are in ${file}.`);
process.exit(mistakes.length > 0 ? 1 : 0);
