import type { EnemyId } from '../src/data/enemies';
import { ENEMIES } from '../src/data/enemies';
import { PEOPLE } from '../src/data/people';
import { QUESTS } from '../src/data/quests';
import type { QuestId, QuestStep } from '../src/data/quests';
import { SKILLS, SKILL_IDS } from '../src/data/skills';
import type { SkillId } from '../src/data/skills';
import { TALKS } from '../src/data/talks';
import { END } from '../src/data/talk';
import type { Zone } from '../src/data/zones';
import { afterFight, fightWith, goTo, newGame, restAt } from '../src/game/game';
import type { Game } from '../src/game/game';
import { levelOf } from '../src/game/levels';
import { heroesOf, inParty, partyAt } from '../src/game/party';
import { wishOf } from '../src/game/people';
import { finishQuest, happened, openQuests, startQuest, statusOf } from '../src/game/quests';
import { learn, whyNotLearn } from '../src/game/talents';
import { artOf, musicOf, skillSound } from '../src/world/files';
import { standingEnemies, touched } from '../src/world/meet';
import { createWorld, createWorldAt, walk } from '../src/world/walk';
import type { World } from '../src/world/walk';
import { exitTaken, screenAt } from '../src/world/zones';
import type { Place } from '../src/world/zones';
import { smart } from './players';
import { playFight } from './simulate';

export interface Journey {
  /** What a player could not get past. This list must be empty before the game is published. */
  problems: string[];
  fights: number;
  lost: number;
  level: number;
  quests: number;
  screens: number;
}

type Side = 'left' | 'right';
/** One moment of walking, in milliseconds. */
const MOMENT = 50;
/** Longer than any screen takes, in milliseconds. */
const LONGEST_WALK = 120_000;
/** So many fights for one thing mean that it cannot be done. */
const PATIENCE = 60;
/** Music that belongs to no zone. */
const MORE_MUSIC = ['music_title_01', 'music_fight_01', 'music_boss_01'];

const nameOf = ({ zone, screen }: Place) => `${zone}/${screen}`;

/** Every screen that can be reached from here, with the ends to walk to. */
function roadsFrom(zones: Zone[], start: Place): Map<string, Side[]> {
  const roads = new Map<string, Side[]>([[nameOf(start), []]]);
  const open = [start];
  for (const place of open) {
    for (const side of ['left', 'right'] as const) {
      const exit = screenAt(zones, place).exits[side];
      if (!exit) continue;
      const next = { zone: exit.zone ?? place.zone, screen: exit.screen };
      if (roads.has(nameOf(next))) continue;
      roads.set(nameOf(next), [...roads.get(nameOf(place))!, side]);
      open.push(next);
    }
  }
  return roads;
}

/** Plays the whole game with the real rules, only without a screen: walks, talks, fights, rests and learns. */
export function playWorld(zones: Zone[], seed = 1): Journey {
  const problems = new Set<string>();
  let game = newGame(zones, seed);
  let world: World = createWorld(screenAt(zones, game.place).width);
  let [fights, lost] = [0, 0];

  function settle(next: Game): void {
    game = inParty(next, partyAt(zones, next));
    // Every point goes into the first skill that takes it.
    for (let id; (id = SKILL_IDS.find((one) => isOfPair(one) && whyNotLearn(game, one) === null)); ) game = learn(game, id);
  }
  const isOfPair = (id: SkillId) => heroesOf(game.pair).includes(SKILLS[id].hero);

  function lookAround(): void {
    const screen = screenAt(zones, game.place);
    for (const { id, x } of screen.objects) if (id === 'lamp') settle(restAt(game, x));
    for (const { id } of screen.people) talkTo(id);
  }

  function talkTo(person: string): void {
    // A hello, a new quest, a thank you, and perhaps the next quest.
    for (let i = 0; i < 10; i++) {
      const wish = wishOf(game, person);
      const talk = wish.type === 'talk' ? wish.talk : QUESTS[wish.quest].talks[wish.type];
      const before = JSON.stringify([game.flags, game.quests]);
      listen(talk);
      settle(happened(game, { type: 'talk', person }));
      if (wish.type === 'start') settle(startQuest(game, wish.quest));
      if (wish.type === 'end') settle(finishQuest(game, wish.quest));
      if (JSON.stringify([game.flags, game.quests]) === before) return;
    }
  }

  /** Says yes to the first answer each time. */
  function listen(name: string): void {
    const talk = TALKS[name];
    if (!talk) {
      problems.add(`There is no talk called ${name}.`);
      return;
    }
    const flags = new Set(game.flags);
    let at = 0;
    for (let lines = 0; at < talk.length; lines++) {
      if (lines > 500) {
        problems.add(`The talk ${name} never ends.`);
        break;
      }
      const line = talk[at];
      const answer = line.answers?.[0];
      for (const flag of [line.sets, answer?.sets]) if (flag) flags.add(flag);
      const goes = answer?.goes ?? line.goes;
      if (goes === END) break;
      at = goes ? talk.findIndex(({ id }) => id === goes) : at + 1;
      if (at < 0) {
        problems.add(`The talk ${name} leads to ${goes}, which does not exist.`);
        break;
      }
    }
    settle({ ...game, flags: [...flags] });
  }

  /** False when it was lost, and the pair is at the lamp again. */
  function fight(id: EnemyId, key: string, golden: boolean): boolean {
    fights++;
    const before = game;
    const end = playFight(fightWith(game, id, golden), smart, seed * 1000 + fights);
    settle(afterFight(game, key, end));
    if (end.result === 'won') return true;
    lost++;
    world = createWorldAt(screenAt(zones, game.place).width, game.x, 1);
    if (lost > PATIENCE) problems.add(`${ENEMIES[id].name} on ${nameOf(before.place)} is too strong for level ${levelOf(before.xp)}.`);
    return false;
  }

  /** Walks to one end, and fights whoever stands in the way. True when the next screen came. */
  function walkTo(side: Side): boolean {
    const direction = side === 'right' ? 1 : -1;
    for (let time = 0; time < LONGEST_WALK; time += MOMENT) {
      world = walk(world, direction, MOMENT);
      const met = touched(standingEnemies(game.place, screenAt(zones, game.place), game, time), world.human.x, null);
      if (met && !fight(met.id, met.key, met.golden)) return false;
      const next = exitTaken(zones, game.place, world, direction);
      if (!next) continue;
      world = createWorld(screenAt(zones, next.place).width, next.from);
      settle(goTo(game, next.place, world.human.x));
      lookAround();
      return true;
    }
    problems.add(`Nobody can walk to the ${side} end of ${nameOf(game.place)}.`);
    return false;
  }

  /** After a lost fight the way begins again at the lamp. */
  function travel(to: string): boolean {
    for (let tries = 0; tries < PATIENCE; tries++) {
      const road = roadsFrom(zones, game.place).get(to);
      if (!road) {
        problems.add(`There is no way from ${nameOf(game.place)} to ${to}.`);
        return false;
      }
      if (road.length === 0) return true;
      walkTo(road[0]);
    }
    problems.add(`${to} is never reached.`);
    return false;
  }

  const placesWith = (has: (place: Place) => boolean) =>
    zones.flatMap((zone) => zone.screens.map((screen) => ({ zone: zone.id, screen: screen.id }))).filter(has).map(nameOf);

  /** Where this step can go on. Rests come from walking there again. */
  function goalsOf(step: QuestStep | undefined, giver: string): string[] {
    const person = (id: string) => placesWith((place) => screenAt(zones, place).people.some((one) => one.id === id));
    if (!step) return person(giver);
    if (step.type === 'talk') return person(step.person);
    if (step.type === 'reach') return placesWith(({ zone, screen }) => zone === step.zone && screen === step.screen);
    const fits = (id: EnemyId) => (step.type === 'defeat' ? id === step.enemy : ENEMIES[id].drop === step.find);
    return placesWith((place) => screenAt(zones, place).enemies.some(({ id }) => fits(id)));
  }

  function clearScreen(): void {
    const here = nameOf(game.place);
    for (const { key, id, golden } of standingEnemies(game.place, screenAt(zones, game.place), game, 0)) {
      if (!fight(id, key, golden)) return;
      if (nameOf(game.place) !== here) return;
    }
  }

  function finish(id: QuestId): void {
    const { title, steps, giver } = QUESTS[id];
    for (let tries = 0; tries < PATIENCE && statusOf(game, id) !== 'done'; tries++) {
      const goals = goalsOf(steps[game.quests[id].step], giver);
      if (goals.length === 0) {
        problems.add(`The quest "${title}" stops at step ${game.quests[id].step + 1}: nobody and nothing for it is in the world.`);
        return;
      }
      const goal = goals[tries % goals.length];
      const before = JSON.stringify(game.quests[id]);
      if (!travel(goal)) return;
      lookAround();
      clearScreen();
      // Nothing new here: the enemies come back after a rest.
      if (JSON.stringify(game.quests[id]) === before) game = { ...game, beaten: [], seed: game.seed + 1 };
    }
    if (statusOf(game, id) !== 'done') problems.add(`The quest "${title}" never ends.`);
  }

  settle(game);
  const start = nameOf(game.place);
  lookAround();
  const reached = roadsFrom(zones, game.place);
  const all = placesWith(() => true);
  for (const place of all) {
    if (!reached.has(place)) problems.add(`No road leads to ${place}.`);
    else {
      travel(place);
      clearScreen();
    }
    for (const id of openQuests(game)) finish(id);
  }
  travel(start);
  for (const id of Object.keys(QUESTS)) {
    if (statusOf(game, id) !== 'done') problems.add(`The quest "${QUESTS[id].title}" is not finished.`);
  }
  for (const { people } of zones.flatMap(({ screens }) => screens)) {
    for (const { id } of people) if (!PEOPLE[id]) problems.add(`Nobody knows ${id}.`);
  }
  return {
    problems: [...problems],
    fights,
    lost,
    level: levelOf(game.xp),
    quests: Object.keys(QUESTS).filter((id) => statusOf(game, id) === 'done').length,
    screens: reached.size,
  };
}

/** The files that the zones ask for and that do not exist yet. Files are names without .png, .jpg or .mp3. */
export function missingFiles(zones: Zone[], files: Set<string>): { art: string[]; sounds: string[] } {
  const missing = (names: string[]) => [...new Set(names)].filter((name) => !files.has(name)).sort();
  return { art: missing([...zones.flatMap(artOf), 'bg_title_a']), sounds: missing([...zones.flatMap(musicOf), ...MORE_MUSIC, ...SKILL_IDS.map(skillSound)]) };
}
