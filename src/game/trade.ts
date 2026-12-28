import { GEAR, SELL_SHARE } from '../data/gear';
import type { GearId } from '../data/gear';
import { ITEMS, MOST_OF_ONE } from '../data/items';
import type { ItemId } from '../data/items';
import type { Game } from './game';

/** Something that can be bought: food, or a piece of gear. */
export type Ware = { food: ItemId } | { gear: GearId };

export function wareOf(ware: Ware): { name: string; price: number } {
  return 'food' in ware ? ITEMS[ware.food] : GEAR[ware.gear];
}

export function countOf(game: Game, ware: Ware): number {
  return ('food' in ware ? game.bag[ware.food] : game.gear[ware.gear]) ?? 0;
}

function give(game: Game, ware: Ware, amount: number): Game {
  const count = countOf(game, ware) + amount;
  if ('food' in ware) return { ...game, bag: { ...game.bag, [ware.food]: count } };
  return { ...game, gear: { ...game.gear, [ware.gear]: count } };
}

export function isFull(game: Game, ware: Ware): boolean {
  return 'food' in ware && countOf(game, ware) >= MOST_OF_ONE;
}

export function buy(game: Game, ware: Ware): Game {
  const { price } = wareOf(ware);
  if (price > game.copper || isFull(game, ware)) throw new Error('This cannot be bought now');
  return give({ ...game, copper: game.copper - price }, ware, 1);
}

export function sellPrice(ware: Ware): number {
  return Math.floor(wareOf(ware).price * SELL_SHARE);
}

export function sell(game: Game, ware: Ware): Game {
  if (countOf(game, ware) === 0) throw new Error('There is nothing to sell');
  return give({ ...game, copper: game.copper + sellPrice(ware) }, ware, -1);
}

/** A present from a quest or a monster. Food above the limit is left behind. */
export function gift(game: Game, ware: Ware, amount = 1): Game {
  if ('gear' in ware) return give(game, ware, amount);
  return give(game, ware, Math.min(amount, MOST_OF_ONE - countOf(game, ware)));
}
