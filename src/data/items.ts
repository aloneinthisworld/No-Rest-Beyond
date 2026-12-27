export type ItemId = 'honeyBread' | 'mintTea';

interface ItemBase {
  name: string;
}

export interface Food extends ItemBase {
  kind: 'food';
  /** The share of full health that it gives back, from 0 to 1. */
  heals: number;
  /** One short sentence for the list in the fight. */
  effect: (hero: string) => string;
}

export interface Drink extends ItemBase {
  kind: 'drink';
  /** Energy for one hero, or for the pair when the bars are merged. */
  energy: number;
  effect: (who: string) => string;
}

export type Item = Food | Drink;

export const ITEMS: Record<ItemId, Item> = {
  honeyBread: {
    name: 'Honey bread',
    kind: 'food',
    heals: 0.5,
    effect: (hero) => `Gives ${hero} half of the full health.`,
  },
  mintTea: {
    name: 'Mint tea',
    kind: 'drink',
    energy: 40,
    effect: (who) => `Gives ${who} 40 energy.`,
  },
};

/** How many of each item are in the bag. */
export type Bag = Record<ItemId, number>;

export const EMPTY_BAG: Bag = { honeyBread: 0, mintTea: 0 };
