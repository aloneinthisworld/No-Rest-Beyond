// The computer plays many fights and prints how hard the game is.
// Run: npm run simulate, or npm run simulate -- 5000 for more fights.
import { runnerImport } from 'vite';

const fights = Number(process.argv[2] ?? 1000);
if (!Number.isInteger(fights) || fights < 1) {
  console.error('Give a whole number of fights, for example: npm run simulate -- 5000');
  process.exit(1);
}
const { module } = await runnerImport('./tools/simulate.ts');
console.log(module.report(fights));
