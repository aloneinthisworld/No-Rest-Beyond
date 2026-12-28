import type { Stats } from './balance';

/** What enemies leave behind. Rose keeps the bones and Dexter the fish. */
export type FindId = 'boarRib';

export interface Find {
  name: string;
  kind: 'bone' | 'fish';
  /** Five of a kind give everyone one point of this, once. */
  stat: keyof Stats;
}

export const FINDS: Record<FindId, Find> = {
  boarRib: { name: 'Boar rib', kind: 'bone', stat: 'stm' },
};

export const FIND_IDS = Object.keys(FINDS) as FindId[];
export const FULL_SET = 5;
