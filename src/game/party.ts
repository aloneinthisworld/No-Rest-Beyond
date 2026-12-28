import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import type { Party, Zone } from '../data/zones';
import type { Game } from './game';

const OTHER: Record<PairId, PairId> = { first: 'second', second: 'first' };

export function partyAt(zones: Zone[], { place }: Pick<Game, 'place'>): Party {
  return zones.find(({ id }) => id === place.zone)!.party;
}

/** Each zone belongs to one pair. Where all four walk together, the pair stays as it is.
 *  Level, coins and bag belong to everyone, so only the pair changes. */
export function inParty(game: Game, party: Party): Game {
  return party === 'all' || party === game.pair ? game : { ...game, pair: party };
}

export const otherPair = (game: Game): Game => ({ ...game, pair: OTHER[game.pair] });
export const heroesOf = (pair: PairId) => [PAIRS[pair].human, PAIRS[pair].animal];
