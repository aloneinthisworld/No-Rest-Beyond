import type { QuestId } from './quests';
import type { Flag } from './talk';

export interface Person {
  name: string;
  /** The first one that fits is said. Needs and without are flags. */
  talks: { talk: string; needs?: Flag; without?: Flag }[];
  /** The quests this person gives, in order. */
  quests: QuestId[];
}

/** Everyone who stands in the world. Their picture is called person_id_idle.png. */
export const PEOPLE: Record<string, Person> = {
  // Only in the test zone.
  traveler: {
    name: 'A traveler',
    talks: [
      { talk: 'travelerHello', without: 'traveler-met' },
      { talk: 'travelerProud', needs: 'traveler-knows' },
      { talk: 'travelerAgain' },
    ],
    quests: ['testBoars'],
  },
};
