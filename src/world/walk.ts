import { WALK } from '../data/walk';

/** The camera shows this much of the world. It is the width of the game. */
export const VIEW = 960;

/** -1 is left, 1 is right, 0 is standing still. */
export type Direction = -1 | 0 | 1;

export interface Walker {
  x: number;
  /** Game pixels in a second. Below zero is left. */
  speed: number;
  facing: 1 | -1;
  /** The whole way so far, for the steps. */
  walked: number;
}

export interface World {
  width: number;
  human: Walker;
  animal: Walker;
  /** The left edge of what is seen. */
  camera: number;
}

/** The pair comes in at one end of a screen, the human in front. */
export function createWorld(width: number, from: 'left' | 'right' = 'left'): World {
  const standing = (far: number): Walker => ({
    x: from === 'left' ? far : width - far,
    speed: 0,
    facing: from === 'left' ? 1 : -1,
    walked: 0,
  });
  const world = { width, human: standing(WALK.edge + WALK.behind), animal: standing(WALK.edge), camera: 0 };
  return { ...world, camera: cameraFor(world) };
}

/** The pair stands at any place of a screen, like after a fight. */
export function createWorldAt(width: number, x: number, facing: 1 | -1): World {
  const world = createWorld(width, facing === 1 ? 'left' : 'right');
  const inside = (at: number) => Math.min(width - WALK.edge, Math.max(WALK.edge, at));
  const human = { ...world.human, x: inside(x) };
  const animal = { ...world.animal, x: inside(x - facing * WALK.behind) };
  return { ...world, human, animal, camera: cameraFor({ width, human }) };
}

/** Where the camera wants to be: the human in the middle, but never outside the world. */
export function cameraFor({ width, human }: Pick<World, 'width' | 'human'>): number {
  return Math.min(width - VIEW, Math.max(0, human.x - VIEW / 2));
}

/** One moment of walking. It knows no screen and no clock, only how much time went by. */
export function walk(world: World, direction: Direction, time: number): World {
  const human = move(world.human, direction * WALK.speed, time, world.width);
  const animal = follow(world.animal, human, time, world.width);
  const share = 1 - Math.exp(-time / WALK.cameraTime);
  const camera = world.camera + (cameraFor({ ...world, human }) - world.camera) * share;
  return { ...world, human, animal, camera };
}

function move(walker: Walker, wanted: number, time: number, width: number): Walker {
  const most = (WALK.speed * time) / WALK.easeTime;
  const speed = walker.speed + Math.min(most, Math.max(-most, wanted - walker.speed));
  // The middle of the old and the new speed, so that a slow phone walks as far as a fast one.
  const free = walker.x + (((walker.speed + speed) / 2) * time) / 1000;
  const x = Math.min(width - WALK.edge, Math.max(WALK.edge, free));
  return {
    x,
    speed: x === free ? speed : 0,
    facing: wanted === 0 ? walker.facing : wanted > 0 ? 1 : -1,
    walked: walker.walked + Math.abs(x - walker.x),
  };
}

/** The animal goes only when the human is too far away, so it waits when the human turns around. */
function follow(animal: Walker, human: Walker, time: number, width: number): Walker {
  const away = human.x - animal.x;
  const side = away > 0 ? 1 : -1;
  const missing = Math.abs(away) - WALK.behind;
  const place = human.x - side * WALK.behind;
  const beside: Walker = {
    x: place,
    speed: human.speed,
    facing: human.speed === 0 ? animal.facing : side,
    walked: animal.walked + Math.abs(place - animal.x),
  };
  const reach = (WALK.speed * time) / 1000 + 1;
  // Already in its place: it goes and stops together with the human.
  if (missing > -1 && missing < reach && human.speed * side >= 0 && Math.abs(animal.speed) >= Math.abs(human.speed) * 0.5) return beside;
  // It waits, and looks after a human who walks away.
  if (missing <= 0) return { ...move(animal, 0, time, width), facing: human.speed * side > 0 ? side : animal.facing };
  // Slower for the last bit, so that it arrives softly.
  const pace = Math.min(WALK.speed * WALK.catchUp, Math.abs(human.speed) + 30 + missing * 5);
  const next = move(animal, side * pace, time, width);
  return (place - next.x) * side <= 0 ? beside : next;
}
