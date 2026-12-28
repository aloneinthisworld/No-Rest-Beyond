import { ENERGY } from '../data/balance';
import type { HeroId } from '../data/balance';
import { ITEMS, healsOf } from '../data/items';
import type { ItemId } from '../data/items';
import { PAIRS } from '../data/pairs';
import { REFUSALS } from '../data/texts';
import { fullHealth } from './game';
import type { Game } from './game';

/** Why this food would be wasted outside a fight, or null. */
export function whyNotEat(game: Game, id: ItemId, hero: HeroId): string | null {
  if (!game.bag[id]) return REFUSALS.noneLeft;
  const { human, animal } = PAIRS[game.pair];
  const isHungry = (who: HeroId) => game.heroes[who].health < fullHealth(game, who);
  switch (ITEMS[id].kind) {
    case 'food':
      return isHungry(hero) ? null : REFUSALS.fullHealth;
    case 'stew':
      return isHungry(human) || isHungry(animal) ? null : REFUSALS.fullHealth;
    case 'drink':
      return game.heroes[hero].energy < ENERGY.max ? null : REFUSALS.fullEnergy;
    default:
      // Nobody is ill or fallen outside a fight, and there is no enemy to whistle at.
      return REFUSALS.onlyInFights;
  }
}

/** Eating outside a fight. */
export function eat(game: Game, id: ItemId, hero: HeroId): Game {
  const refusal = whyNotEat(game, id, hero);
  if (refusal) throw new Error(`${id}: ${refusal}`);
  const item = ITEMS[id];
  const heroes = { ...game.heroes };
  const heal = (who: HeroId, share: number) => {
    const full = fullHealth(game, who);
    heroes[who] = { ...heroes[who], health: Math.min(full, heroes[who].health + Math.round(full * share)) };
  };
  if (item.kind === 'food') heal(hero, healsOf(item, hero));
  if (item.kind === 'stew') for (const who of Object.values(PAIRS[game.pair])) heal(who, item.heals);
  if (item.kind === 'drink') {
    heroes[hero] = { ...heroes[hero], energy: Math.min(ENERGY.max, heroes[hero].energy + item.energy) };
  }
  return { ...game, heroes, bag: { ...game.bag, [id]: game.bag[id]! - 1 } };
}
