import type { Zone } from '../zones';

export const ZONE01: Zone = {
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
};
