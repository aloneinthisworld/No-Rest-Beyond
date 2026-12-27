import type { HeroId } from './balance';

export type PairId = 'first' | 'second';

export const PAIRS: Record<PairId, { human: HeroId; animal: HeroId }> = {
  first: { human: 'viktor', animal: 'rose' },
  second: { human: 'soraya', animal: 'dexter' },
};
