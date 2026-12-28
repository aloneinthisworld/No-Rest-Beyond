import type { Shop } from '../data/shops';
import type { Person } from '../data/people';
import type { Quest } from '../data/quests';
import { END } from '../data/talk';
import type { Talk } from '../data/talk';
import type { Zone } from '../data/zones';

export interface Content {
  zones: Zone[];
  people: Record<string, Person>;
  quests: Record<string, Quest>;
  /** One for each file of talks. */
  talks: Record<string, Talk>[];
  shops: Record<string, Shop>;
  heroes: string[];
  /** The zones that have a point on the map. */
  map: string[];
}

/** Names that lead to nothing would stop the game in the middle of a zone. This finds them when it starts.
 *  One sentence for each mistake. Places and exits are checked in zones.ts. */
export function checkContent({ zones, people, quests, talks: files, shops, heroes, map }: Content): string[] {
  const mistakes: string[] = [];
  const say = (where: string, what: string) => mistakes.push(`${where}: ${what}`);
  const talks: Record<string, Talk> = Object.assign({}, ...files);
  const names = files.flatMap((file) => Object.keys(file));
  for (const name of new Set(names.filter((one, n) => names.indexOf(one) !== n))) say(`Talk ${name}`, 'there are two with this name.');
  const wantTalk = (where: string, name: string) => name in talks || say(where, `there is no talk called ${name}.`);

  for (const { id, screens } of zones) {
    if (!map.includes(id)) say(`Zone ${id}`, 'it has no point on the map.');
    for (const screen of screens) {
      const where = `Zone ${id}, screen ${screen.id}`;
      for (const person of screen.people) if (!people[person.id]) say(where, `there is no person called ${person.id}.`);
      for (const { before, after } of screen.enemies) for (const talk of [before, after]) if (talk) wantTalk(where, talk);
      if (screen.objects.some((object) => object.id === 'shop') && !shops[id]) say(where, 'the shop has nothing to sell.');
    }
  }

  const flags = new Set(Object.values(talks).flat().flatMap(({ sets, answers = [] }) => [sets, ...answers.map((answer) => answer.sets)]));
  for (const [id, person] of Object.entries(people)) {
    const where = `Person ${id}`;
    for (const { talk, needs } of person.talks) {
      wantTalk(where, talk);
      if (needs && !flags.has(needs)) say(where, `nothing sets ${needs}, so ${talk} is never said.`);
    }
    const last = person.talks.at(-1);
    if (!last || last.needs || last.without) say(where, 'the last talk must always fit, without needs or without.');
    for (const quest of person.quests) {
      if (!quests[quest]) say(where, `there is no quest called ${quest}.`);
      else if (quests[quest].giver !== id) say(where, `the giver of ${quest} is ${quests[quest].giver}.`);
    }
  }

  for (const [id, { giver, steps, talks: said }] of Object.entries(quests)) {
    const where = `Quest ${id}`;
    if (!people[giver]?.quests.includes(id)) say(where, 'nobody gives it.');
    if (steps.length === 0) say(where, 'there is nothing to do.');
    for (const talk of Object.values(said)) wantTalk(where, talk);
  }

  for (const [name, talk] of Object.entries(talks)) {
    const places = [END, ...talk.map(({ id }) => id)];
    for (const { who, goes, answers = [] } of talk) {
      if (!heroes.includes(who) && !people[who]) say(`Talk ${name}`, `nobody is called ${who}.`);
      for (const to of [goes, ...answers.map((answer) => answer.goes)]) {
        if (to !== undefined && !places.includes(to)) say(`Talk ${name}`, `there is no line called ${to}.`);
      }
    }
  }
  return mistakes;
}
