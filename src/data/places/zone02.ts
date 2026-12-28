import type { Zone } from '../zones';

export const ZONE02: Zone = {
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
};
