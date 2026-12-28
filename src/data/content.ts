import type { Content } from '../world/content';
import { MAP } from './map';
import { PEOPLE } from './people';
import { QUESTS } from './quests';
import { SHOPS } from './shops';
import { TALK_FILES } from './talks';
import { HERO_NAMES } from './texts';
import { ZONES } from './zones';

/** Everything that is written for the zones, together, so that it can be checked. */
export const CONTENT: Content = {
  zones: ZONES,
  people: PEOPLE,
  quests: QUESTS,
  talks: TALK_FILES,
  shops: SHOPS,
  heroes: Object.keys(HERO_NAMES),
  map: MAP.map(({ zone }) => zone),
};
