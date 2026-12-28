import { statsAtLevel } from '../data/balance';
import type { HeroId, Stats } from '../data/balance';
import { FINDS, FIND_IDS, FULL_SET } from '../data/collections';
import { GEAR, SLOTS } from '../data/gear';
import type { Bonus, GearId, Slot } from '../data/gear';
import { PAIRS } from '../data/pairs';
import type { Game } from './game';
import { fullHealth } from './game';
import { levelOf } from './levels';

export type Worn = Partial<Record<Slot, GearId>>;

export interface Power {
  stats: Stats;
  weapon: number;
  armor: number;
}

/** Level, gear and full sets together. Everything is added, so the order never matters. */
export function powerOf({ xp, worn, finds }: Pick<Game, 'xp' | 'worn' | 'finds'>, hero: HeroId): Power {
  const stats = { ...statsAtLevel(hero, levelOf(xp)) };
  const power: Power = { stats, weapon: 0, armor: 0 };
  const add = ({ weapon = 0, armor = 0, ...more }: Bonus) => {
    power.weapon += weapon;
    power.armor += armor;
    for (const stat of Object.keys(more) as (keyof Stats)[]) stats[stat] += more[stat] ?? 0;
  };
  for (const slot of SLOTS) {
    const id = worn[hero]?.[slot];
    if (id) add(GEAR[id].adds);
  }
  for (const id of FIND_IDS) if ((finds[id] ?? 0) >= FULL_SET) add({ [FINDS[id].stat]: 1 });
  return power;
}

export function canWear(id: GearId, hero: HeroId): boolean {
  const isHuman = Object.values(PAIRS).some(({ human }) => human === hero);
  const { only } = GEAR[id];
  return !only || (only === 'humans') === isHuman;
}

/** Puts a piece from the bag on. The old one goes back into the bag. */
export function wear(game: Game, hero: HeroId, id: GearId): Game {
  if (!game.gear[id] || !canWear(id, hero)) throw new Error(`${hero} cannot wear ${id}`);
  const free = takeOff(game, hero, GEAR[id].slot);
  const worn = { ...free.worn, [hero]: { ...free.worn[hero], [GEAR[id].slot]: id } };
  return healthy({ ...free, worn, gear: { ...free.gear, [id]: free.gear[id]! - 1 } });
}

export function takeOff(game: Game, hero: HeroId, slot: Slot): Game {
  const id = game.worn[hero]?.[slot];
  if (!id) return game;
  const rest: Worn = { ...game.worn[hero] };
  delete rest[slot];
  const gear = { ...game.gear, [id]: (game.gear[id] ?? 0) + 1 };
  return healthy({ ...game, worn: { ...game.worn, [hero]: rest }, gear });
}

/** Nobody has more health than fits. */
function healthy(game: Game): Game {
  const heroes = { ...game.heroes };
  for (const hero of Object.keys(heroes) as HeroId[]) {
    heroes[hero] = { ...heroes[hero], health: Math.min(heroes[hero].health, fullHealth(game, hero)) };
  }
  return { ...game, heroes };
}

export type Change = [what: keyof Stats | 'weapon' | 'armor', amount: number];

/** What this piece would change for this hero, compared with what they wear now. */
export function changesOf(game: Game, hero: HeroId, id: GearId): Change[] {
  const now = game.worn[hero]?.[GEAR[id].slot];
  const [before, after]: Bonus[] = [now ? GEAR[now].adds : {}, GEAR[id].adds];
  const all: Change[0][] = ['weapon', 'armor', 'str', 'stm', 'agi', 'int'];
  return all.map((what): Change => [what, (after[what] ?? 0) - (before[what] ?? 0)]).filter(([, amount]) => amount !== 0);
}
