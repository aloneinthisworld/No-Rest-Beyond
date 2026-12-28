import { ENEMIES } from '../data/enemies';
import { MEET } from '../data/meet';
import { WALK } from '../data/walk';
import type { Exit, Placed, Screen, Zone } from '../data/zones';
import { VIEW } from './walk';
import type { Direction, World } from './walk';

/** One screen of the world, by its names. */
export interface Place {
  zone: string;
  screen: string;
}

const ID = /^[a-z0-9]+$/;
const BACKGROUND = /^bg_[a-z0-9]+_[a-z0-9]+$/;
const MUSIC = /^[a-z0-9]+_[a-z0-9]+_[0-9]{2}$/;
const PARTS = ['background', 'width', 'enemies', 'people', 'objects', 'exits', 'music'] as const;

export function firstPlace(zones: Zone[]): Place {
  return { zone: zones[0].id, screen: zones[0].screens[0].id };
}

export function findScreen(zones: Zone[], { zone, screen }: Place): Screen | undefined {
  return zones.find(({ id }) => id === zone)?.screens.find(({ id }) => id === screen);
}

export function screenAt(zones: Zone[], place: Place): Screen {
  const found = findScreen(zones, place);
  if (!found) throw new Error(`There is no screen ${place.screen} in zone ${place.zone}.`);
  return found;
}

const leadsTo = ({ zone, screen }: Exit, here: string): Place => ({ zone: zone ?? here, screen });

/** The next screen and the end where the pair comes in, or null while they stay here. */
export function exitTaken(
  zones: Zone[],
  place: Place,
  { human, width }: World,
  direction: Direction,
): { place: Place; from: 'left' | 'right' } | null {
  const { left, right } = screenAt(zones, place).exits;
  if (right && direction === 1 && human.x >= width - WALK.edge) return { place: leadsTo(right, place.zone), from: 'left' };
  if (left && direction === -1 && human.x <= WALK.edge) return { place: leadsTo(left, place.zone), from: 'right' };
  return null;
}

/** Everything that is wrong with the list of zones, one sentence for each mistake. */
export function checkZones(zones: Zone[]): string[] {
  if (zones.length === 0) return ['There are no zones.'];
  return [
    ...twice(zones).map((id) => `There are two zones called ${id}.`),
    ...zones.flatMap((zone) => {
      const where = `Zone ${zone.id}`;
      if (zone.screens.length === 0) return [`${where}: there are no screens.`];
      return [
        ...twice(zone.screens).map((id) => `${where}: there are two screens called ${id}.`),
        ...zone.screens.flatMap((screen) =>
          checkScreen(zones, zone, screen).map((mistake) => `${where}, screen ${screen.id}: ${mistake}`),
        ),
      ];
    }),
  ];
}

function checkScreen(zones: Zone[], zone: Zone, screen: Screen): string[] {
  const missing = PARTS.filter((part) => screen[part] === undefined);
  if (missing.length > 0) return missing.map((part) => `${part} is missing.`);

  const { background, width, enemies, people, objects, exits, music } = screen;
  const mistakes: string[] = [];
  if (!BACKGROUND.test(background)) mistakes.push(`the background ${background} must be called like bg_zone01_a.`);
  if (!MUSIC.test(music)) mistakes.push(`the music ${music} must be called like music_zone01_01.`);
  if (!(width >= VIEW)) mistakes.push(`the width is ${width}. It must be at least ${VIEW}.`);
  for (const { id } of enemies) if (!(id in ENEMIES)) mistakes.push(`there is no enemy called ${id}.`);
  for (const { id } of [...people, ...objects]) {
    if (!ID.test(id)) mistakes.push(`the name ${id} may only have small letters and digits.`);
  }
  for (const { id, x } of [...enemies, ...people, ...objects] as Placed[]) {
    if (!(x >= 0 && x <= width)) mistakes.push(`${id} stands at ${x}, but the screen goes from 0 to ${width}.`);
  }
  // Whoever wakes at a lamp or comes in must be able to take a breath.
  const near = MEET.touch + MEET.wander;
  const calm = [
    ...objects.filter(({ id }) => id === 'lamp').map(({ x }) => ({ x, name: 'the lamp' })),
    { x: WALK.edge + WALK.behind, name: 'the left entrance' },
    ...(exits.right ? [{ x: width - WALK.edge - WALK.behind, name: 'the right entrance' }] : []),
  ];
  for (const { id, x } of enemies) {
    for (const place of calm) {
      if (Math.abs(x - place.x) <= near) mistakes.push(`${id} at ${x} stands too close to ${place.name}. It must be more than ${near} away from ${place.x}.`);
    }
  }
  for (const side of ['left', 'right'] as const) {
    const exit = exits[side];
    if (!exit) continue;
    const to = leadsTo(exit, zone.id);
    if (!findScreen(zones, to)) mistakes.push(`the ${side} exit leads to screen ${to.screen} of zone ${to.zone}, which does not exist.`);
  }
  return mistakes;
}

/** Ids that are there more than once. */
function twice(list: { id: string }[]): string[] {
  const ids = list.map(({ id }) => id);
  return [...new Set(ids.filter((id, n) => ids.indexOf(id) !== n))];
}
