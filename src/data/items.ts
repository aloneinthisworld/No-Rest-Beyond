export type ItemId = 'honeyBread';

export interface Item {
  name: string;
  /** The share of full health that it gives back, from 0 to 1. */
  heals: number;
}

export const ITEMS: Record<ItemId, Item> = {
  honeyBread: { name: 'Honey bread', heals: 0.5 },
};

/** How many of each item are in the bag. */
export type Bag = Record<ItemId, number>;

export const EMPTY_BAG: Bag = { honeyBread: 0 };
