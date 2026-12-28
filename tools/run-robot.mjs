// The computer plays the whole game and prints what is missing or broken.
// Run: npm run robot
import { readdirSync } from 'node:fs';
import { runnerImport } from 'vite';

const { module } = await runnerImport('./tools/robot.ts');
const { module: data } = await runnerImport('./src/data/zones.ts');
const files = new Set(['art', 'sound'].flatMap((folder) => readdirSync(`public/${folder}`)).map((name) => name.replace(/\.\w+$/, '')));
const { problems, fights, lost, level, quests, screens } = module.playWorld(data.ZONES);
const { art, sounds } = module.missingFiles(data.ZONES, files);
const list = (title, lines) => console.log(`\n${title}: ${lines.length}\n${lines.map((line) => `  ${line}`).join('\n')}`);
console.log(`The robot walked through ${screens} screens, won ${fights - lost} of ${fights} fights, finished ${quests} quests and is at level ${level}.`);
list('Problems', problems);
list('Missing art', art);
list('Missing sounds', sounds);
process.exit(problems.length > 0 ? 1 : 0);
