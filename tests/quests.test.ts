import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PEOPLE } from '../src/data/people';
import { QUESTS } from '../src/data/quests';
import type { Quest } from '../src/data/quests';
import { LONGEST_LINE } from '../src/data/talk';
import type { Talk } from '../src/data/talk';
import { TALKS } from '../src/data/talks';
import { ZONES } from '../src/data/zones';
import { newGame } from '../src/game/game';
import type { Game } from '../src/game/game';
import { signOf, wishOf } from '../src/game/people';
import { canStart, finishQuest, happened, nextWords, openQuests, questXp, startQuest, statusOf } from '../src/game/quests';
import type { QuestEvent } from '../src/game/quests';
import { START } from '../src/save/settings';
import { follow } from '../src/scenes/talk';
import { rewardLines } from '../src/scenes/quest-log';
import { fits, talkSize, wrap } from '../src/ui/words';

const quest = (id: string, kind: Quest['kind'], zoneLevel = 1, reward: Quest['reward'] = {}): Quest => ({
  ...QUESTS.testBoars, title: id, kind, zoneLevel, reward,
});
beforeAll(() => {
  Object.assign(QUESTS, { a: quest('a', 'side', 10, { copper: 250 }), b: quest('b', 'side'), c: quest('c', 'side'), m: quest('m', 'main'), n: quest('n', 'main') });
});
afterAll(() => {
  for (const id of ['a', 'b', 'c', 'm', 'n']) delete QUESTS[id];
});

const start = (): Game => ({ ...newGame(ZONES), flags: ['traveler-met'] });
const ROAD: QuestEvent = { type: 'reach', zone: 'zone01', screen: 'road' };
const BOAR: QuestEvent = { type: 'defeat', enemy: 'thornBoar' };
const RIB: QuestEvent = { type: 'collect', find: 'boarRib' };
const all = (game: Game, ...events: QuestEvent[]) => events.reduce(happened, game);

describe('a quest', () => {
  it('runs from start to reward in three steps, and waits for the right things', () => {
    let game = startQuest(start(), 'testBoars');
    expect(nextWords(game, 'testBoars')).toBe('Walk to the road in the east.');
    game = all(game, BOAR, RIB, { type: 'talk', person: 'traveler' });
    expect(game.quests.testBoars.step).toBe(0);
    game = all(game, ROAD, BOAR);
    expect(nextWords(game, 'testBoars')).toBe('Drive two Thorn Boars away. 1 / 2');
    game = all(game, BOAR, RIB);
    expect(statusOf(game, 'testBoars')).toBe('ready');
    expect(nextWords(game, 'testBoars')).toBe('Go back to the traveler.');
    const after = finishQuest(game, 'testBoars');
    expect(after).toMatchObject({ xp: 300, bag: { villageStew: 1 } });
    expect(openQuests(after)).toEqual([]);
    expect(() => finishQuest(after, 'testBoars')).toThrow();
    expect(canStart(after, 'testBoars')).toBe(false);
  });

  it('a step to a place counts when they stand there already', () => {
    expect(startQuest({ ...start(), place: { zone: 'zone01', screen: 'road' } }, 'testBoars').quests.testBoars.step).toBe(1);
  });

  it('one main quest and two side quests at once, the main one first', () => {
    let game = startQuest(startQuest(start(), 'a'), 'b');
    expect([canStart(game, 'c'), canStart(game, 'm')]).toEqual([false, true]);
    game = startQuest(game, 'm');
    expect(canStart(game, 'n')).toBe(false);
    expect(openQuests(game)).toEqual(['m', 'a', 'b']);
  });

  it('the reward is right for level 1 and level 10', () => {
    expect([questXp('testBoars'), questXp('a')]).toEqual([300, 3000]);
    expect(rewardLines('testBoars')).toEqual(['+300 XP', 'Village stew']);
    expect(rewardLines('a')).toEqual(['+3000 XP', '2 silver 50 copper']);
    const ready = { ...start(), quests: { a: { step: 3, count: 0, done: false } } };
    const after = finishQuest(ready, 'a');
    expect(after).toMatchObject({ xp: 3000, copper: 250 });
  });
});

describe('people', () => {
  it('say hello first, and greet differently the second time', () => {
    const fresh = { ...newGame(ZONES), quests: { testBoars: { step: 3, count: 0, done: true } } };
    const talk = (flags: string[]) => wishOf({ ...fresh, flags }, 'traveler');
    expect(talk([])).toEqual({ type: 'talk', talk: 'travelerHello' });
    expect(talk(['traveler-met'])).toEqual({ type: 'talk', talk: 'travelerAgain' });
    expect(talk(['traveler-met', 'traveler-knows'])).toEqual({ type: 'talk', talk: 'travelerProud' });
  });
  it('have a sign for something new and for good news', () => {
    expect(signOf(start(), 'traveler')).toBe('!');
    expect(wishOf(start(), 'traveler')).toEqual({ type: 'start', quest: 'testBoars' });
    const going = startQuest(start(), 'testBoars');
    expect([signOf(going, 'traveler'), wishOf(going, 'traveler').type]).toEqual([null, 'going']);
    const ready = all(going, ROAD, BOAR, BOAR, RIB);
    expect([signOf(ready, 'traveler'), wishOf(ready, 'traveler').type]).toEqual(['?', 'end']);
  });
  it('every talk that somebody needs exists', () => {
    for (const { talks, quests } of Object.values(PEOPLE)) {
      for (const { talk } of talks) expect(TALKS[talk], talk).toBeDefined();
      for (const id of quests) for (const talk of Object.values(QUESTS[id].talks)) expect(TALKS[talk], talk).toBeDefined();
    }
  });
});

describe('a talk', () => {
  const read = (talk: Talk, answers: number[]) => {
    const said: string[] = [];
    let line: Talk[number] | null = talk[0];
    while (line && said.length < 50) {
      said.push(line.says);
      line = follow(talk, line, line.answers ? line.answers[answers.shift()!].goes : line.goes);
    }
    return said;
  };
  it('ten lines, and an answer leads to another line and back together', () => {
    const [yes, no] = [read(TALKS.travelerHello, [0]), read(TALKS.travelerHello, [1])];
    expect([yes.length, no.length]).toEqual([10, 8]);
    expect(yes.at(-1)).toBe(no.at(-1));
  });
  it('fits into its window at every text size', () => {
    for (const textSize of [0, 1, 2]) {
      const size = talkSize({ ...START, textSize });
      const lines = wrap('m'.repeat(9).concat(' ').repeat(LONGEST_LINE / 10), fits(694, size));
      expect(lines.length * size * 1.25).toBeLessThanOrEqual(125);
    }
    expect(wrap('one two three', 7)).toEqual(['one two', 'three']);
  });
});
