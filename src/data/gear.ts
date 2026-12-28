import type { Stats } from './balance';

export type GearId =
  | 'huntersKnife' | 'trimmedClaws' | 'ropeCollar' | 'wovenVest' | 'warmPebble'
  | 'bronzeHook' | 'mazeThreadCollar' | 'bullHideCoat' | 'woodenHorse';

/** Every hero can wear one of each. */
export type Slot = 'weapon' | 'collar' | 'armor' | 'charm';
export const SLOTS: Slot[] = ['weapon', 'collar', 'armor', 'charm'];

/** What a piece adds. Weapon is damage for every hit, and armor is health. */
export interface Bonus extends Partial<Stats> {
  weapon?: number;
  armor?: number;
}

export interface Gear {
  name: string;
  slot: Slot;
  level: number;
  /** In copper. The shop buys it back for a quarter. */
  price: number;
  /** Knives are for hands and claws are for paws. Without it, everyone can wear it. */
  only?: 'humans' | 'animals';
  adds: Bonus;
}

/** Each zone adds its own tier here. The numbers are first guesses: weapon 1 + level, armor 4 + 3 x level. */
export const GEAR: Record<GearId, Gear> = {
  huntersKnife: { name: "Hunter's Knife", slot: 'weapon', level: 1, price: 60, only: 'humans', adds: { weapon: 2 } },
  trimmedClaws: { name: 'Trimmed Claws', slot: 'weapon', level: 1, price: 60, only: 'animals', adds: { weapon: 2 } },
  ropeCollar: { name: 'Rope Collar', slot: 'collar', level: 1, price: 40, adds: { str: 1, agi: 1 } },
  wovenVest: { name: 'Woven Vest', slot: 'armor', level: 1, price: 40, adds: { armor: 7 } },
  warmPebble: { name: 'Warm Pebble', slot: 'charm', level: 1, price: 40, adds: { stm: 1, int: 1 } },
  bronzeHook: { name: 'Bronze Hook', slot: 'weapon', level: 3, price: 180, adds: { weapon: 4 } },
  mazeThreadCollar: { name: 'Maze-Thread Collar', slot: 'collar', level: 3, price: 120, adds: { str: 1, agi: 3 } },
  bullHideCoat: { name: 'Bull-Hide Coat', slot: 'armor', level: 3, price: 120, adds: { armor: 13 } },
  woodenHorse: { name: 'Wooden Horse', slot: 'charm', level: 3, price: 120, adds: { stm: 1, int: 3 } },
};

export const GEAR_IDS = Object.keys(GEAR) as GearId[];
/** The share of the price that a shop pays. */
export const SELL_SHARE = 0.25;
