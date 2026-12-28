/** The road in one drawing: thirteen points, in game pixels. Each has the id of its zone. */
export const MAP: { zone: string; x: number; y: number }[] = [
  { zone: 'zone01', x: 76, y: 250 },
  { zone: 'zone02', x: 176, y: 158 },
  { zone: 'zone03', x: 288, y: 134 },
  { zone: 'zone04', x: 400, y: 150 },
  { zone: 'zone05', x: 508, y: 176 },
  { zone: 'zone06', x: 176, y: 340 },
  { zone: 'zone07', x: 288, y: 366 },
  { zone: 'zone08', x: 400, y: 350 },
  { zone: 'zone09', x: 508, y: 326 },
  { zone: 'zone10', x: 608, y: 250 },
  { zone: 'zone11', x: 706, y: 222 },
  { zone: 'zone12', x: 800, y: 254 },
  { zone: 'zone13', x: 890, y: 216 },
];

/** Two journeys leave the first point and meet again at the tenth. The numbers are places in MAP. */
export const ROADS: number[][] = [
  [0, 1, 2, 3, 4, 9],
  [0, 5, 6, 7, 8, 9],
  [9, 10, 11, 12],
];
