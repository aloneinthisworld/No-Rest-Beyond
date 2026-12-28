import type { Zone } from '../data/zones';
import { findScreen } from '../world/zones';
import { goTo } from './game';
import type { Game, Lamp } from './game';

/** The lamps of this zone where the pair has rested, in the order of the first rest. */
export function lampsIn({ lamps }: Pick<Game, 'lamps'>, zone: string): Lamp[] {
  return lamps.filter(({ place }) => place.zone === zone);
}

/** In a story moment nobody can leave by the map. */
export function mayTravel(zones: Zone[], { place }: Pick<Game, 'place'>): boolean {
  return !findScreen(zones, place)?.noTravel;
}

export const travelTo = (game: Game, { place, x }: Lamp): Game => goTo(game, place, x);
