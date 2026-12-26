// Shows how far the plan is. Run: npm run progress
//
// docs/done.txt is public and holds only step numbers.
// The step names are private. They come from the "Steps Week" files in the private/
// folder, or in the folder given like this: npm run progress -- "path/to/folder"
// With them it also writes private/progress.md, the checklist. Git ignores private/.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOTAL_STEPS = 500;

/** Finds every "### [ ] 014. Name" heading with its tool and minutes. */
export function readSteps(text) {
  const heading =
    /^### \[.\] (\d+)\. (.+?)\s*$\s*\*\*Tool:\*\* (.+?) · \*\*Time:\*\* (.+?)(?: ·.*)?$/gm;
  return [...text.matchAll(heading)].map(([, number, name, tool, time]) => ({
    number: Number(number),
    name,
    tool,
    time,
  }));
}

/** Reads the finished step numbers. Lines that start with # are notes. */
export function readDone(text) {
  const words = text.replace(/^#.*$/gm, '').split(/\s+/).filter(Boolean);
  const wrong = words.filter((w) => !/^\d+$/.test(w) || Number(w) < 1 || Number(w) > TOTAL_STEPS);
  if (wrong.length > 0) throw new Error(`docs/done.txt has a wrong step number: ${wrong.join(', ')}`);
  return new Set(words.map(Number));
}

/** Next is the step after the furthest finished one. Open are the ones skipped before it. */
export function summary(done, steps) {
  const label = (number) => {
    const step = steps.find((s) => s.number === number);
    const id = String(number).padStart(3, '0');
    return step ? `${id}. ${step.name} (${step.tool}, ${step.time})` : id;
  };
  const furthest = Math.max(0, ...done);
  const open = [];
  for (let n = 1; n < furthest; n++) if (!done.has(n)) open.push(n);

  const lines = [`${done.size} of ${TOTAL_STEPS} steps are done.`];
  lines.push(furthest < TOTAL_STEPS ? `Next: ${label(furthest + 1)}` : 'That was the last step.');
  if (open.length > 0) lines.push('Still open from before:', ...open.map((n) => `  ${label(n)}`));
  return lines.join('\n');
}

export function checklist(done, steps) {
  const rows = steps.map((s) => {
    const id = String(s.number).padStart(3, '0');
    return `- [${done.has(s.number) ? 'x' : ' '}] ${id}. ${s.name} · ${s.tool} · ${s.time}`;
  });
  return `# Progress\n\n${summary(done, steps)}\n\n${rows.join('\n')}\n`;
}

function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const folder = process.argv[2] ?? join(root, 'private');
  const files = existsSync(folder)
    ? readdirSync(folder).filter((f) => /steps week.*\.md$/i.test(f)).sort()
    : [];
  const steps = files
    .flatMap((f) => readSteps(readFileSync(join(folder, f), 'utf8').replaceAll('\r\n', '\n')))
    .sort((a, b) => a.number - b.number);
  const done = readDone(readFileSync(join(root, 'docs/done.txt'), 'utf8'));

  console.log(summary(done, steps));
  if (steps.length === 0) {
    console.log('\nTo see step names, copy the "Steps Week" files into the private folder.');
    return;
  }
  mkdirSync(join(root, 'private'), { recursive: true });
  writeFileSync(join(root, 'private/progress.md'), checklist(done, steps));
  console.log('\nThe full checklist is in private/progress.md');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
