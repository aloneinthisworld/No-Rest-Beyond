import type { FindId } from '../data/collections';
import type { EnemyId } from '../data/enemies';
import { MOST_SIDE_QUESTS, QUESTS, QUEST_XP } from '../data/quests';
import type { QuestId, QuestStep } from '../data/quests';
import { rested } from './game';
import type { Game } from './game';
import { MAX_XP, levelOf } from './levels';
import { gift } from './trade';

/** Where the pair is in a quest. Step equal to the number of steps means: go back to the giver. */
export interface QuestState {
  step: number;
  count: number;
  done: boolean;
}

export type QuestEvent =
  | { type: 'defeat'; enemy: EnemyId }
  | { type: 'collect'; find: FindId }
  | { type: 'talk'; person: string }
  | { type: 'reach'; zone: string; screen: string };

export type QuestSign = 'new' | 'going' | 'ready' | 'done';

export function statusOf({ quests }: Pick<Game, 'quests'>, id: QuestId): QuestSign {
  const state = quests[id];
  if (!state) return 'new';
  if (state.done) return 'done';
  return state.step === QUESTS[id].steps.length ? 'ready' : 'going';
}

const isOpen = (game: Game, id: QuestId) => ['going', 'ready'].includes(statusOf(game, id));

export function openQuests(game: Game): QuestId[] {
  const kinds = { main: 0, side: 1 };
  return Object.keys(QUESTS)
    .filter((id) => isOpen(game, id))
    .sort((a, b) => kinds[QUESTS[a].kind] - kinds[QUESTS[b].kind]);
}

/** One main quest and two side quests at once are enough. */
export function canStart(game: Game, id: QuestId): boolean {
  const { kind } = QUESTS[id];
  const same = openQuests(game).filter((other) => QUESTS[other].kind === kind).length;
  return statusOf(game, id) === 'new' && same < (kind === 'main' ? 1 : MOST_SIDE_QUESTS);
}

export function startQuest(game: Game, id: QuestId): Game {
  const started = { ...game, quests: { ...game.quests, [id]: { step: 0, count: 0, done: false } } };
  // They may already stand where the first step leads.
  return happened(started, { type: 'reach', zone: game.place.zone, screen: game.place.screen });
}

function fits(step: QuestStep, event: QuestEvent): boolean {
  switch (step.type) {
    case 'defeat':
      return event.type === 'defeat' && event.enemy === step.enemy;
    case 'collect':
      return event.type === 'collect' && event.find === step.find;
    case 'talk':
      return event.type === 'talk' && event.person === step.person;
    case 'reach':
      return event.type === 'reach' && event.zone === step.zone && event.screen === step.screen;
  }
}

/** Something happened in the world. Every open quest that waits for it goes on. */
export function happened(game: Game, event: QuestEvent): Game {
  const quests = { ...game.quests };
  for (const id of openQuests(game)) {
    const { step, count, done } = quests[id];
    const now = QUESTS[id].steps[step];
    if (!now || !fits(now, event)) continue;
    const full = count + 1 >= ('count' in now ? now.count : 1);
    quests[id] = { step: full ? step + 1 : step, count: full ? 0 : count + 1, done };
  }
  return { ...game, quests };
}

/** The one sentence that says what to do now, with a count when there is one. */
export function nextWords({ quests }: Game, id: QuestId): string {
  const { steps, back } = QUESTS[id];
  const { step, count } = quests[id];
  const now = steps[step];
  if (!now) return back;
  return 'count' in now && now.count > 1 ? `${now.says} ${count} / ${now.count}` : now.says;
}

export function questXp(id: QuestId): number {
  return QUEST_XP * QUESTS[id].zoneLevel;
}

/** The giver says thank you. */
export function finishQuest(game: Game, id: QuestId): Game {
  if (statusOf(game, id) !== 'ready') throw new Error(`${id} is not ready`);
  const { reward } = QUESTS[id];
  const quests = { ...game.quests, [id]: { ...game.quests[id], done: true } };
  const paid = { ...game, quests, xp: Math.min(MAX_XP, game.xp + questXp(id)), copper: game.copper + (reward.copper ?? 0) };
  const after = reward.ware ? gift(paid, reward.ware) : paid;
  return levelOf(after.xp) > levelOf(game.xp) ? rested(after) : after;
}
