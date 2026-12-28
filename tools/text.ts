import { PEOPLE } from '../src/data/people';
import { QUESTS } from '../src/data/quests';
import { LONGEST_LINE } from '../src/data/talk';
import type { Talk } from '../src/data/talk';
import { TALKS } from '../src/data/talks';
import { HERO_NAMES } from '../src/data/texts';
import type { Zone } from '../src/data/zones';

/** Words with this many letters are worth a second look. The game should use simple ones. */
const LONG_WORD = 11;

const NAMES: Record<string, string> = { ...HERO_NAMES, ...Object.fromEntries(Object.entries(PEOPLE).map(([id, { name }]) => [id, name])) };

/** Everything that is wrong with one talk. */
export function checkTalk(name: string, talk: Talk): string[] {
  if (talk.length === 0) return [`${name}: there are no lines.`];
  return talk.flatMap(({ who, sound, says, answers = [] }, n) => {
    const where = `${name}, line ${n + 1}`;
    const mistakes: string[] = [];
    if (!NAMES[who]) mistakes.push(`${where}: nobody is called ${who}.`);
    for (const words of [says, ...answers.map((answer) => answer.says)]) {
      if (words.trim() === '') mistakes.push(`${where}: it is empty.`);
      if (words.length > LONGEST_LINE) mistakes.push(`${where}: it has ${words.length} letters, and ${LONGEST_LINE} are the most.`);
    }
    if (sound !== undefined && sound.trim() === '') mistakes.push(`${where}: the sound is empty.`);
    if (answers.length > 3) mistakes.push(`${where}: it has ${answers.length} answers, and three are the most.`);
    return mistakes;
  });
}

export const checkTalks = (talks: Record<string, Talk> = TALKS): string[] => Object.entries(talks).flatMap(([name, talk]) => checkTalk(name, talk));

/** Long words, each once, for a second look. They are not mistakes. */
export function longWords(talks: Record<string, Talk> = TALKS): string[] {
  const words = Object.values(talks)
    .flat()
    .flatMap(({ says, answers = [] }) => [says, ...answers.map((answer) => answer.says)])
    .flatMap((line) => line.toLowerCase().match(/[a-z']+/g) ?? []);
  return [...new Set(words.filter((word) => word.length >= LONG_WORD))].sort();
}

/** All talks as one text, in the order in which a player meets them. */
export function script(zones: Zone[]): string {
  const left = new Set(Object.keys(TALKS));
  const lines: string[] = ['# Every word that is spoken', ''];
  const tell = (name: string) => {
    if (!left.delete(name)) return;
    lines.push(`### ${name}`, '');
    for (const { who, sound, says, answers = [], id } of TALKS[name]) {
      lines.push(`${id ? `(${id}) ` : ''}**${NAMES[who] ?? who}:** ${sound ? `*${sound}* ` : ''}${says}`, '');
      for (const answer of answers) lines.push(`- "${answer.says}" goes to (${answer.goes})`);
      if (answers.length > 0) lines.push('');
    }
  };
  for (const zone of zones) {
    lines.push(`## ${zone.name}`, '');
    for (const { people, enemies } of zone.screens) {
      for (const { id } of people) {
        PEOPLE[id]?.talks.forEach(({ talk }) => tell(talk));
        for (const quest of PEOPLE[id]?.quests ?? []) {
          const { title, steps, back, talks } = QUESTS[quest];
          lines.push(`**Quest: ${title}.** ${[...steps.map(({ says }) => says), back].join(' ')}`, '');
          [talks.start, talks.going, talks.end].forEach(tell);
        }
      }
      for (const { before, after } of enemies) for (const talk of [before, after]) if (talk) tell(talk);
    }
  }
  if (left.size > 0) lines.push('## Nobody says these yet', '');
  [...left].forEach(tell);
  return lines.join('\n');
}
