import type { EnemyId } from './enemies';
import type { PairId } from './pairs';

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
 * The whole world. To add a screen, copy one, give it its own id, and let an exit lead to it.
 * Nothing else has to change. The game checks this list when it starts and says what is wrong.
 */
export const ZONES: Zone[] = [
  {
    id: 'zone01',
    name: 'Zone 1',
    party: 'first',
    // Two test screens, until the real places are painted.
    screens: [
      {
        id: 'meadow',
        background: 'bg_zone01_a',
        width: 1600,
        enemies: [{ id: 'thornBoar', x: 1110 }],
        people: [{ id: 'traveler', x: 330 }],
        objects: [
          { id: 'lamp', x: 520 },
          { id: 'shop', x: 800 },
        ],
        exits: { right: { screen: 'road' } },
        music: 'music_zone01_01',
      },
      {
        id: 'road',
        background: 'bg_zone01_b',
        width: 2000,
        enemies: [
          { id: 'thornBoar', x: 900 },
          { id: 'thornBoar', x: 1500 },
        ],
        people: [],
        objects: [],
        exits: { left: { screen: 'meadow' }, right: { zone: 'zone02', screen: 'gate' } },
        music: 'music_zone01_01',
      },
    ],
  },
  {
    id: 'zone02',
    name: 'Zone 2',
    party: 'second',
    // One test screen, to see the other pair and to travel.
    screens: [
      {
        id: 'gate',
        background: 'bg_zone02_a',
        width: 1500,
        enemies: [{ id: 'thornBoar', x: 1150 }],
        people: [],
        objects: [{ id: 'lamp', x: 480 }],
        exits: { left: { zone: 'zone01', screen: 'road' } },
        music: 'music_zone02_01',
      },
    ],
  },
];
