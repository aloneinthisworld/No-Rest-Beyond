import type { Hero } from '../combat/types';
import { FEEL } from '../data/feel';

/** Which picture a hero shows, and for how many milliseconds already. */
export interface Mood {
  wounded: boolean;
  age: number;
}

export const USUAL: Mood = { wounded: false, age: Infinity };

/** Between the two limits the mood stays as it was. Falling does not change it. */
export function nextMood(mood: Mood, { health, maxHealth }: Pick<Hero, 'health' | 'maxHealth'>, time: number): Mood {
  const share = health / maxHealth;
  const wounded = mood.wounded ? share <= FEEL.usualAbove : health > 0 && share < FEEL.woundedBelow;
  return wounded === mood.wounded ? { wounded, age: mood.age + time } : { wounded, age: 0 };
}

/** True during the white flash that hides the change of the picture. */
export function isChanging({ age }: Mood): boolean {
  return age < FEEL.moodFlash;
}
