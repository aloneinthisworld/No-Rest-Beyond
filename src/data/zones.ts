import type { EnemyId } from './enemies';
import type { PairId } from './pairs';
import { ZONE01 } from './places/zone01';
import { ZONE02 } from './places/zone02';

/** Who walks through a zone. */
export type Party = PairId | 'all';

/** Where a screen leads. Without a zone, it is a screen of the same zone. */
export interface Exit {
  zone?: string;
  screen: string;
}

/** Someone or something that stands on the ground. x is the middle, in game pixels from the left end of the screen. */
export interface Placed {
  id: string;
  x: number;
}

export interface Screen {
  id: string;
  /** The painted place behind everyone: public/art/bg_name_letter.jpg, written without .jpg. */
  background: string;
  /** In game pixels. At least 960, which is what the player sees at once. */
  width: number;
  /** Before and after are names of talks around the fight, for a boss. */
  enemies: (Placed & { id: EnemyId; before?: string; after?: string })[];
  /** Their picture is called person_id_idle.png. */
  people: Placed[];
  /** Their picture is called object_id_idle.png. */
  objects: Placed[];
  /** Where the pair comes to at the left and the right end. Without an exit, the world ends there. */
  exits: { left?: Exit; right?: Exit };
  /** public/sound/group_name_number.mp3, written without .mp3. */
  music: string;
  /** A story moment: nobody can leave by the map. */
  noTravel?: true;
}

export interface Zone {
  id: string;
  name: string;
  party: Party;
  /** The pair begins at the left end of the first screen. */
  screens: Screen[];
}

/**
 * The whole world, one file for each zone in the folder places. To add a screen, copy one in its zone,
 * give it its own id, and let an exit lead to it. To add a zone, copy a file and write its name here.
 * Nothing else has to change. The game checks everything when it starts and says what is wrong.
 */
export const ZONES: Zone[] = [ZONE01, ZONE02];
