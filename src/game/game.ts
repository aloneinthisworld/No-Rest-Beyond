import type { FightSetup } from '../combat/fight';
import type { Able } from '../combat/power';
import type { FightState, Side } from '../combat/types';
import { ENERGY, XP, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import type { EnemyId } from '../data/enemies';
import type { Bag } from '../data/items';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { FIRST_SKILLS } from '../data/talents';
import type { Learned } from '../data/skills';
import type { Zone } from '../data/zones';
import { firstPlace } from '../world/zones';
import type { Place } from '../world/zones';
import { MAX_XP, levelOf } from './levels';

/** How a hero is between two fights. */
export interface Condition {
  health: number;
  energy: number;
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
  heroes: Record<HeroId, Condition>;
  place: Place;
  /** Where the human stands on this screen. */
  x: number;
  /** Enemies that stay away for now, by their places. */
  beaten: string[];
  /** The last lamp they rested at. Before the first one, they wake where the journey began. */
  lamp: { place: Place; x: number };
}

const HEROES: HeroId[] = ['viktor', 'rose', 'soraya', 'dexter'];
const SIDES: Side[] = ['human', 'animal'];
/** What is in the bag at the beginning. */
const FIRST_BAG: Bag = { honeyBread: 2, mintTea: 0 };

export function newGame(zones: Zone[]): Game {
  const place = firstPlace(zones);
  return rested({
    pair: 'first',
    xp: 0,
    skills: { ...FIRST_SKILLS },
    bag: { ...FIRST_BAG },
    heroes: {} as Game['heroes'],
    place,
    x: 0,
    beaten: [],
    lamp: { place, x: 0 },
  });
}

/** What decides how strong the skills of a hero are now. */
export function ableOf({ xp }: Game, hero: HeroId): Able {
  const level = levelOf(xp);
  return { level, stats: statsAtLevel(hero, level), weapon: 0 };
}

export function fullHealth(game: Game, hero: HeroId): number {
  const { level, stats } = ableOf(game, hero);
  return heroHealth(stats.stm, level);
}

/** Everyone is healthy and full of energy. */
export function rested(game: Game): Game {
  const full = (hero: HeroId): Condition => ({ health: fullHealth(game, hero), energy: ENERGY.max });
  return { ...game, heroes: Object.fromEntries(HEROES.map((hero) => [hero, full(hero)])) as Game['heroes'] };
}

/** A fight counts only whole energy. */
const ready = ({ health, energy }: Condition): Condition => ({ health, energy: Math.floor(energy) });

/** A fight against an enemy in the world, with everything as it is now. */
export function fightWith({ pair, xp, bag, heroes, skills }: Game, enemy: EnemyId): FightSetup {
  const { human, animal } = PAIRS[pair];
  return { human, animal, level: levelOf(xp), bag, skills, enemy, start: { human: ready(heroes[human]), animal: ready(heroes[animal]) } };
}

/** Resting at a lamp: everyone is well again, and so are the enemies. This is where the pair wakes after a lost fight. */
export function restAt(game: Game, x: number): Game {
  return { ...rested(game), x, beaten: [], lamp: { place: game.place, x } };
}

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
    return { ...rested(game), place, x, beaten: [] };
  }
  const heroes = { ...game.heroes };
  for (const side of SIDES) {
    const { id, health, energy } = fight[side];
    heroes[id] = { health, energy: fight.merged ? Math.floor(energy / 2) : energy };
  }
  const after = { ...game, heroes, bag: fight.bag };
  if (fight.result !== 'won') return after;
  const won = { ...after, xp: Math.min(MAX_XP, game.xp + rewardOf(fight).xp), beaten: [...game.beaten, key] };
  // A new level makes everyone well again.
  return levelOf(won.xp) > levelOf(game.xp) ? rested(won) : won;
}

/** What a won fight brings. */
export function rewardOf({ enemy }: FightState): { xp: number } {
  return { xp: XP.perEnemyLevel * enemy.level };
}

/** The pair comes to another screen. In a new zone everyone they beat is back. */
export function goTo(game: Game, place: Place, x: number): Game {
  return { ...game, place, x, beaten: place.zone === game.place.zone ? game.beaten : [] };
}
