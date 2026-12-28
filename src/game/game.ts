import type { FightSetup } from '../combat/fight';
import type { Able } from '../combat/power';
import type { FightState, Side } from '../combat/types';
import { ENERGY, heroHealth } from '../data/balance';
import type { HeroId } from '../data/balance';
import { FINDS } from '../data/collections';
import type { FindId } from '../data/collections';
import { ENEMIES } from '../data/enemies';
import type { EnemyId } from '../data/enemies';
import type { GearId } from '../data/gear';
import type { Bag } from '../data/items';
import { MEET } from '../data/meet';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import type { QuestId } from '../data/quests';
import type { Flag } from '../data/talk';
import { FIRST_SKILLS } from '../data/talents';
import type { Learned } from '../data/skills';
import type { Zone } from '../data/zones';
import { firstPlace } from '../world/zones';
import type { Place } from '../world/zones';
import { powerOf } from './gear';
import type { Worn } from './gear';
import { MAX_XP, levelOf } from './levels';
import { happened } from './quests';
import type { QuestState } from './quests';

/** How a hero is between two fights. */
export interface Condition {
  health: number;
  energy: number;
}

/** Where a lamp stands. */
export interface Lamp {
  place: Place;
  x: number;
}

/** The whole journey. It holds only plain data, so that it can be saved, and nothing here changes it in place. */
export interface Game {
  pair: PairId;
  /** Shared by all four heroes. The level comes from it. */
  xp: number;
  /** What all four heroes have learned. */
  skills: Learned;
  /** One bag for everyone. */
  bag: Bag;
  /** Gear in the bag that nobody wears. */
  gear: Partial<Record<GearId, number>>;
  worn: Partial<Record<HeroId, Worn>>;
  /** All money, in copper. */
  copper: number;
  /** How many bones and fish of each kind they have. */
  finds: Partial<Record<FindId, number>>;
  /** Every bone that they ever found. It never goes down and is never shown: a late zone needs it. */
  bonesEver: number;
  /** Names from data/story-items.ts. */
  story: string[];
  /** What was said and chosen in talks. */
  flags: Flag[];
  quests: Record<QuestId, QuestState>;
  /** A talk that must still be heard to its end, after a won fight. It waits, even when the player leaves in the middle. */
  says: string | null;
  heroes: Record<HeroId, Condition>;
  place: Place;
  /** Where the human stands on this screen. */
  x: number;
  /** Enemies that stay away for now, by their places. */
  beaten: string[];
  /** Decides who is golden. It changes whenever the enemies come back. */
  seed: number;
  /** The last lamp they rested at. Before the first one, they wake where the journey began. */
  lamp: Lamp;
  /** Every lamp they rested at. The map leads there. */
  lamps: Lamp[];
}

const HEROES: HeroId[] = ['viktor', 'rose', 'soraya', 'dexter'];
const SIDES: Side[] = ['human', 'animal'];
/** What is in the bag at the beginning. */
const FIRST_BAG: Bag = { honeyBread: 2, mintTea: 0 };

export function newGame(zones: Zone[], seed = 1): Game {
  const place = firstPlace(zones);
  const { party } = zones[0];
  return rested({
    pair: party === 'all' ? 'first' : party,
    xp: 0,
    skills: { ...FIRST_SKILLS },
    bag: { ...FIRST_BAG },
    gear: {},
    worn: {},
    copper: 0,
    finds: {},
    bonesEver: 0,
    story: [],
    flags: [],
    quests: {},
    says: null,
    heroes: {} as Game['heroes'],
    place,
    x: 0,
    beaten: [],
    seed,
    lamp: { place, x: 0 },
    lamps: [],
  });
}

/** What decides how strong the skills of a hero are now. */
export function ableOf(game: Game, hero: HeroId): Able {
  const { stats, weapon } = powerOf(game, hero);
  return { level: levelOf(game.xp), stats, weapon };
}

export function fullHealth(game: Game, hero: HeroId): number {
  const { stats, armor } = powerOf(game, hero);
  return heroHealth(stats.stm, levelOf(game.xp), armor);
}

/** Everyone is healthy and full of energy. */
export function rested(game: Game): Game {
  const full = (hero: HeroId): Condition => ({ health: fullHealth(game, hero), energy: ENERGY.max });
  return { ...game, heroes: Object.fromEntries(HEROES.map((hero) => [hero, full(hero)])) as Game['heroes'] };
}


/** A fight against an enemy in the world, with everything as it is now. */
export function fightWith(game: Game, enemy: EnemyId, golden = false): FightSetup {
  const { xp, bag, heroes, skills } = game;
  const { human, animal } = PAIRS[game.pair];
  // A fight counts only whole energy.
  const ready = (hero: HeroId) => ({
    health: heroes[hero].health,
    energy: Math.floor(heroes[hero].energy),
    ...powerOf(game, hero),
  });
  return { human, animal, level: levelOf(xp), bag, skills, enemy, golden, start: { human: ready(human), animal: ready(animal) } };
}

/** The enemies are back, and other ones may be golden. */
const allBack = ({ seed }: Game) => ({ beaten: [], seed: seed + 1 });

/** Resting at a lamp: everyone is well again, and so are the enemies. This is where the pair wakes after a lost fight. */
export function restAt(game: Game, x: number): Game {
  const lamp = { place: game.place, x };
  const isKnown = game.lamps.some((other) => isSameLamp(other, lamp));
  return { ...rested(game), x, ...allBack(game), lamp, lamps: isKnown ? game.lamps : [...game.lamps, lamp] };
}

/** Nobody rests twice at exactly the same spot, so near is the same lamp. */
const isSameLamp = (a: Lamp, b: Lamp) => a.place.zone === b.place.zone && a.place.screen === b.place.screen && Math.abs(a.x - b.x) < 2 * MEET.near;

/** Energy comes back while nobody fights. Health does not. */
export function breathe(game: Game, time: number): Game {
  if (HEROES.every((hero) => game.heroes[hero].energy === ENERGY.max)) return game;
  const more = (ENERGY.outside * time) / 1000;
  const heroes = { ...game.heroes };
  for (const hero of HEROES) heroes[hero] = { ...heroes[hero], energy: Math.min(ENERGY.max, heroes[hero].energy + more) };
  return { ...game, heroes };
}

/** The journey after a fight. A lost fight costs only the way back: no XP, no coins, no items. */
export function afterFight(game: Game, key: string, fight: FightState): Game {
  if (fight.result === 'lost') {
    const { place, x } = game.lamp;
    return { ...rested(game), place, x, ...allBack(game) };
  }
  const heroes = { ...game.heroes };
  for (const side of SIDES) {
    const { id, health, energy } = fight[side];
    heroes[id] = { health, energy: fight.merged ? Math.floor(energy / 2) : energy };
  }
  const after = { ...game, heroes, bag: fight.bag };
  if (fight.result !== 'won') return after;
  let won: Game = { ...collect(after, fight), beaten: [...game.beaten, key] };
  if (fight.enemy.id) won = happened(won, { type: 'defeat', enemy: fight.enemy.id });
  const find = fight.reward?.drop && fight.enemy.id && ENEMIES[fight.enemy.id].drop;
  if (find) won = happened(won, { type: 'collect', find });
  // A new level makes everyone well again.
  return levelOf(won.xp) > levelOf(game.xp) ? rested(won) : won;
}

/** What a won fight brings. */
function collect(game: Game, { reward, enemy }: FightState): Game {
  if (!reward) return game;
  const more = { ...game, xp: Math.min(MAX_XP, game.xp + reward.xp), copper: game.copper + reward.copper };
  const find = enemy.id && ENEMIES[enemy.id].drop;
  if (!reward.drop || !find) return more;
  const bones = FINDS[find].kind === 'bone' ? 1 : 0;
  const finds = { ...game.finds, [find]: (game.finds[find] ?? 0) + 1 };
  return { ...more, finds, bonesEver: game.bonesEver + bones };
}

/** The pair comes to another screen. In a new zone everyone they beat is back. */
export function goTo(game: Game, place: Place, x: number): Game {
  const there = { ...game, place, x, ...(place.zone === game.place.zone ? {} : allBack(game)) };
  return happened(there, { type: 'reach', ...place });
}
