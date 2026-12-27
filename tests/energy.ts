import type { FightState } from '../src/combat/types';

/** The same fight with this much energy: one number for both heroes, or one for each. */
export function withEnergy(fight: FightState, human: number, animal = human): FightState {
  return { ...fight, human: { ...fight.human, energy: human }, animal: { ...fight.animal, energy: animal } };
}
