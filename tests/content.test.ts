import { expect, it } from 'vitest';
import { CONTENT } from '../src/data/content';
import type { QuestId } from '../src/data/quests';
import { checkContent } from '../src/world/content';
import type { Content } from '../src/world/content';

it('finds nothing wrong with the real content', () => {
  expect(checkContent(CONTENT)).toEqual([]);
});

const quest = (id: QuestId, content: Content) => content.quests[id];
const cases: [string, (content: Content) => void, string][] = [
  ['an unknown person', ({ zones }) => zones[0].screens[0].people.push({ id: 'elder', x: 1 }), 'Zone zone01, screen meadow: there is no person called elder.'],
  ['a boss without words', ({ zones }) => (zones[0].screens[0].enemies[0].before = 'roar'), 'Zone zone01, screen meadow: there is no talk called roar.'],
  ['an empty shop', ({ shops }) => delete shops.zone01, 'Zone zone01, screen meadow: the shop has nothing to sell.'],
  ['a zone beside the map', ({ map }) => map.splice(1, 1), 'Zone zone02: it has no point on the map.'],
  ['a flag that is never set', ({ people }) => (people.traveler.talks[1].needs = 'knows'), 'Person traveler: nothing sets knows, so travelerProud is never said.'],
  ['a person who falls silent', ({ people }) => people.traveler.talks.pop(), 'Person traveler: the last talk must always fit, without needs or without.'],
  ['an unknown quest', ({ people }) => people.traveler.quests.push('bees'), 'Person traveler: there is no quest called bees.'],
  ['a quest that nobody gives', ({ people }) => (people.traveler.quests = []), 'Quest testBoars: nobody gives it.'],
  ['a quest without a talk', (content) => (quest('testBoars', content).talks.end = 'thanks'), 'Quest testBoars: there is no talk called thanks.'],
  ['an answer that leads nowhere', ({ talks }) => (talks[0].travelerHello[5].answers![0].goes = 'hwo'), 'Talk travelerHello: there is no line called hwo.'],
  ['an unknown speaker', ({ talks }) => (talks[0].travelerProud[0].who = 'travler'), 'Talk travelerProud: nobody is called travler.'],
  ['the same talk in two files', ({ talks }) => talks.push({ boarsEnd: talks[0].boarsEnd }), 'Talk boarsEnd: there are two with this name.'],
];
it.each(cases)('finds %s', (_, change, mistake) => {
  const content = structuredClone(CONTENT);
  change(content);
  expect(checkContent(content)).toEqual([mistake]);
});
