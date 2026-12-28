import type { FightSetup } from '../combat/fight';
import type { FightState, Side } from '../combat/types';
import { ENERGY, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import type { EnemyId } from '../data/enemies';
import type { Bag } from '../data/items';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import type { Zone } from '../data/zones';
import { firstPlace } from '../world/zones';
import type { Place } from '../world/zones';

/** How a hero is between two fights. */
export interface Condition {
  health: number;
  energy: number;
}

/** The whole journey. It holds only plain data, so that it can be saved, and nothing here changes it in place. */
export interface Game {
  pair: PairId;
  level: number;
  /** One bag for everyone. */
  bag: Bag;
  heroes: Record<HeroId, Condition>;
  place: Place;
  /** Where the human stands on this screen. */
  x: number;
  /** Enemies that stay away for now, by their places. */
  beaten: string[];
}

const HEROES: HeroId[] = ['viktor', 'rose', 'soraya', 'dexter'];
const SIDES: Side[] = ['human', 'animal'];
/** What is in the bag at the beginning. */
const FIRST_BAG: Bag = { honeyBread: 2, mintTea: 0 };

export function newGame(zones: Zone[]): Game {
  return rested({
    pair: 'first',
    level: 1,
    bag: { ...FIRST_BAG },
    heroes: {} as Game['heroes'],
    place: firstPlace(zones),
    x: 0,
    beaten: [],
  });
}

export function fullHealth({ level }: Game, hero: HeroId): number {
  return heroHealth(statsAtLevel(hero, level).stm, level);
}

/** Everyone is healthy and full of energy. */
export function rested(game: Game): Game {
  const full = (hero: HeroId): Condition => ({ health: fullHealth(game, hero), energy: ENERGY.max });
  return { ...game, heroes: Object.fromEntries(HEROES.map((hero) => [hero, full(hero)])) as Game['heroes'] };
}

/** A fight against an enemy in the world, with everything as it is now. */
export function fightWith({ pair, level, bag, heroes }: Game, enemy: EnemyId): FightSetup {
  const { human, animal } = PAIRS[pair];
  return { human, animal, level, bag, enemy, start: { human: heroes[human], animal: heroes[animal] } };
}

/** The journey after a fight. A lost fight changes nothing: no coins, no items. */
export function afterFight(game: Game, key: string, fight: FightState): Game {
  if (fight.result === 'lost') return game;
  const heroes = { ...game.heroes };
  for (const side of SIDES) {
    const { id, health, energy } = fight[side];
    heroes[id] = { health, energy: fight.merged ? Math.floor(energy / 2) : energy };
  }
  const beaten = fight.result === 'won' ? [...game.beaten, key] : game.beaten;
  return { ...game, heroes, bag: fight.bag, beaten };
}

/** The pair comes to another screen. In a new zone everyone they beat is back. */
export function goTo(game: Game, place: Place, x: number): Game {
  return { ...game, place, x, beaten: place.zone === game.place.zone ? game.beaten : [] };
}
