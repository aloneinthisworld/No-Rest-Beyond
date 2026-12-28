import type { GearId } from './gear';
import type { ItemId } from './items';

export interface Shop {
  name: string;
  foods: ItemId[];
  gear: GearId[];
}

/** One shop for each zone that has one. It opens at an object called shop. */
export const SHOPS: Record<string, Shop> = {
  zone01: {
    name: 'The shop',
    foods: ['driedFish', 'meatyBone', 'honeyBread', 'villageStew', 'mintTea', 'bitterHerbs', 'warmBroth', 'clayWhistle'],
    gear: ['huntersKnife', 'trimmedClaws', 'ropeCollar', 'wovenVest', 'warmPebble'],
  },
};
