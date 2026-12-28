import { PEOPLE } from '../data/people';
import type { QuestId } from '../data/quests';
import type { Game } from './game';
import { canStart, statusOf } from './quests';

/** What a person wants from the pair now. */
export type Wish = { type: 'end' | 'start' | 'going'; quest: QuestId } | { type: 'talk'; talk: string };

export function wishOf(game: Game, person: string): Wish {
  const { quests, talks } = PEOPLE[person];
  // First a real hello, then the quests.
  const talk = talks.find(({ needs, without }) => (!needs || game.flags.includes(needs)) && !(without && game.flags.includes(without)));
  const isNew = talk?.without !== undefined;
  const ready = quests.find((id) => statusOf(game, id) === 'ready');
  if (ready) return { type: 'end', quest: ready };
  const fresh = quests.find((id) => canStart(game, id));
  if (fresh && !isNew) return { type: 'start', quest: fresh };
  const going = quests.find((id) => statusOf(game, id) === 'going');
  if (going && !isNew) return { type: 'going', quest: going };
  return { type: 'talk', talk: talk!.talk };
}

/** The sign above the head: an exclamation mark for something new, a question mark when they wait for good news. */
export function signOf(game: Game, person: string): '!' | '?' | null {
  const { quests } = PEOPLE[person];
  if (quests.some((id) => statusOf(game, id) === 'ready')) return '?';
  return quests.some((id) => canStart(game, id)) ? '!' : null;
}
