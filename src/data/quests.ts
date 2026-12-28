import type { Ware } from '../game/trade';
import type { FindId } from './collections';
import type { EnemyId } from './enemies';

export type QuestId = string;

/** Says is the one sentence that tells the player what to do now. */
export type QuestStep = { says: string } & (
  | { type: 'defeat'; enemy: EnemyId; count: number }
  | { type: 'collect'; find: FindId; count: number }
  | { type: 'talk'; person: string }
  | { type: 'reach'; zone: string; screen: string }
);

export interface Quest {
  title: string;
  kind: 'main' | 'side';
  /** The person who gives it and who thanks for it. */
  giver: string;
  /** XP is 300 times this. */
  zoneLevel: number;
  steps: QuestStep[];
  /** What to do when all steps are done. */
  back: string;
  reward: { copper?: number; ware?: Ware };
  /** The names of the talks before, during and after. */
  talks: { start: string; going: string; end: string };
}

/** At most this many side quests at once, and one main quest. */
export const MOST_SIDE_QUESTS = 2;
export const QUEST_XP = 300;

export const QUESTS: Record<QuestId, Quest> = {
  // Only in the test zone.
  testBoars: {
    title: 'A quiet road',
    kind: 'side',
    giver: 'traveler',
    zoneLevel: 1,
    steps: [
      { type: 'reach', zone: 'zone01', screen: 'road', says: 'Walk to the road in the east.' },
      { type: 'defeat', enemy: 'thornBoar', count: 2, says: 'Drive two Thorn Boars away.' },
      { type: 'collect', find: 'boarRib', count: 1, says: 'Find a boar rib. They leave one now and then.' },
    ],
    back: 'Go back to the traveler.',
    reward: { ware: { food: 'villageStew' } },
    talks: { start: 'boarsStart', going: 'boarsGoing', end: 'boarsEnd' },
  },
};
