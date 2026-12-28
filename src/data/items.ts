import type { HeroId } from './balance';

export type ItemId =
  | 'driedFish' | 'meatyBone' | 'honeyBread' | 'villageStew'
  | 'mintTea' | 'bitterHerbs' | 'warmBroth' | 'clayWhistle';

interface ItemBase {
  name: string;
  /** In copper. The shop buys it back for a quarter. */
  price: number;
  /** One short sentence. Who is a hero, or the pair when the energy bars are merged. */
  effect: (who: string) => string;
}

/** Gives one hero back a share of full health, from 0 to 1. */
export interface Food extends ItemBase {
  kind: 'food';
  heals: number;
  /** This hero likes it so much that it helps more. */
  loved?: { hero: HeroId; heals: number };
}

/** Gives both heroes back this share. */
export interface Stew extends ItemBase {
  kind: 'stew';
  heals: number;
}

export interface Drink extends ItemBase {
  kind: 'drink';
  /** Energy for one hero, or for the pair when the bars are merged. */
  energy: number;
}

/** Takes Poison, Bleed and Stone away. */
export interface Herbs extends ItemBase {
  kind: 'herbs';
}

/** A fallen friend stands up with this share of health. */
export interface Broth extends ItemBase {
  kind: 'broth';
  heals: number;
}

/** An ordinary enemy loses its turn. */
export interface Whistle extends ItemBase {
  kind: 'whistle';
}

export type Item = Food | Stew | Drink | Herbs | Broth | Whistle;

export const ITEMS: Record<ItemId, Item> = {
  driedFish: {
    name: 'Dried fish',
    price: 20,
    kind: 'food',
    heals: 0.3,
    loved: { hero: 'dexter', heals: 0.4 },
    effect: (who) => `Gives ${who} some health. Dexter loves it.`,
  },
  meatyBone: {
    name: 'Meaty bone',
    price: 20,
    kind: 'food',
    heals: 0.3,
    loved: { hero: 'rose', heals: 0.4 },
    effect: (who) => `Gives ${who} some health. Rose loves it.`,
  },
  honeyBread: {
    name: 'Honey bread',
    price: 60,
    kind: 'food',
    heals: 0.5,
    effect: (who) => `Gives ${who} half of the full health.`,
  },
  villageStew: {
    name: 'Village stew',
    price: 90,
    kind: 'stew',
    heals: 0.25,
    effect: () => 'Gives both a quarter of their full health.',
  },
  mintTea: {
    name: 'Mint tea',
    price: 80,
    kind: 'drink',
    energy: 40,
    effect: (who) => `Gives ${who} 40 energy.`,
  },
  bitterHerbs: {
    name: 'Bitter herbs',
    price: 40,
    kind: 'herbs',
    effect: (who) => `Takes Poison, Bleed and Stone from ${who}.`,
  },
  warmBroth: {
    name: 'Warm broth',
    price: 150,
    kind: 'broth',
    heals: 0.3,
    effect: () => 'A fallen friend stands up again.',
  },
  clayWhistle: {
    name: 'Clay whistle',
    price: 70,
    kind: 'whistle',
    effect: () => 'An ordinary enemy loses its turn.',
  },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
/** The pair cannot carry more of one kind. */
export const MOST_OF_ONE = 9;

/** How many of each item are in the bag. What is not in it is not there. */
export type Bag = Partial<Record<ItemId, number>>;

export function healsOf(food: Food, hero: HeroId): number {
  return food.loved?.hero === hero ? food.loved.heals : food.heals;
}
