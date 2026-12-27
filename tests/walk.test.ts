import { describe, expect, it } from 'vitest';
import { WALK } from '../src/data/walk';
import { createHands } from '../src/ui/hands';
import { GAME_WIDTH } from '../src/ui/screen';
import { swayOf } from '../src/ui/world';
import { cameraFor, createWorld, walk } from '../src/world/walk';
import type { Direction, World } from '../src/world/walk';

const WIDTH = 2400;
/** Walks for some seconds, 60 frames in each. */
function after(world: World, direction: Direction, seconds: number): World {
  for (let i = 0; i < seconds * 60; i++) world = walk(world, direction, 1000 / 60);
  return world;
}
const start = () => createWorld(WIDTH);

describe('walking', () => {
  it('goes right and left, and looks that way', () => {
    const right = after(start(), 1, 1);
    expect(right.human.x).toBeGreaterThan(start().human.x + WALK.speed * 0.8);
    expect(right.human.facing).toBe(1);
    const left = after(right, -1, 0.5);
    expect(left.human.x).toBeLessThan(right.human.x);
    expect(left.human.facing).toBe(-1);
  });

  it('stops soon after letting go, and keeps looking the same way', () => {
    const going = after(start(), 1, 1);
    const stopped = after(going, 0, 1);
    expect(stopped.human.x - going.human.x).toBeLessThan(30);
    expect(stopped.human.speed).toBe(0);
    expect(stopped.human.facing).toBe(1);
    expect(after(stopped, 0, 1).human).toEqual(stopped.human);
  });

  it('crosses the screen in 3 to 4 seconds: calm and quick', () => {
    expect(GAME_WIDTH / WALK.speed).toBeGreaterThan(3);
    expect(GAME_WIDTH / WALK.speed).toBeLessThan(4);
  });

  it('nobody leaves the world', () => {
    const right = after(start(), 1, 20);
    expect(right.human.x).toBe(WIDTH - WALK.edge);
    const left = after(right, -1, 20);
    expect(left.human.x).toBe(WALK.edge);
    expect(left.animal.x).toBeLessThan(WIDTH);
    expect(left.human.speed).toBe(0);
  });

  it('is the same on a slow phone', () => {
    let slow = start();
    for (let i = 0; i < 20; i++) slow = walk(slow, 1, 50);
    expect(Math.abs(slow.human.x - after(start(), 1, 1).human.x)).toBeLessThan(10);
  });
});

describe('the animal', () => {
  it('follows a few steps behind', () => {
    const right = after(start(), 1, 3);
    expect(right.human.x - right.animal.x).toBeGreaterThan(WALK.behind - 5);
    expect(right.human.x - right.animal.x).toBeLessThan(WALK.behind + 40);
    expect(right.animal.facing).toBe(1);
  });

  it('waits when the human turns around, and then follows on the other side', () => {
    const right = after(start(), 1, 3);
    const turned = after(right, -1, 0.3);
    expect(Math.abs(turned.animal.x - right.animal.x)).toBeLessThan(40);
    const left = after(right, -1, 3);
    expect(left.animal.x - left.human.x).toBeGreaterThan(WALK.behind - 5);
    expect(left.animal.facing).toBe(-1);
  });

  it('looks after the human who passes by', () => {
    const turned = after(after(start(), 1, 3), -1, 0.8);
    expect(turned.human.x).toBeLessThan(turned.animal.x);
    expect(turned.animal.facing).toBe(-1);
  });

  it('never jumps from one place to another', () => {
    let world = start();
    for (let i = 0; i < 900; i++) {
      const direction = ([1, 0, -1, 1, -1, 0] as const)[Math.floor(i / 70) % 6];
      const next = walk(world, direction, 1000 / 60);
      expect(Math.abs(next.animal.x - world.animal.x)).toBeLessThan((WALK.speed * WALK.catchUp) / 60 + 1.5);
      world = next;
    }
  });

  it('comes to rest too', () => {
    const stopped = after(after(start(), 1, 2), 0, 2);
    expect(stopped.animal.speed).toBe(0);
    expect(stopped.human.x - stopped.animal.x).toBeCloseTo(WALK.behind, 0);
  });
});

describe('the camera', () => {
  it('follows and never shows what is outside the world', () => {
    expect(cameraFor(start())).toBe(0);
    let world = start();
    for (let i = 0; i < 900; i++) {
      world = walk(world, i < 600 ? 1 : -1, 1000 / 60);
      expect(world.camera).toBeGreaterThanOrEqual(0);
      expect(world.camera).toBeLessThanOrEqual(WIDTH - GAME_WIDTH);
      expect(world.human.x - world.camera).toBeGreaterThan(0);
      expect(world.human.x - world.camera).toBeLessThan(GAME_WIDTH);
    }
    expect(after(start(), 1, 20).camera).toBeCloseTo(WIDTH - GAME_WIDTH, 0);
  });
});

describe('the sway', () => {
  it('is there while walking, and gone at rest', () => {
    const walking = after(start(), 1, 1).human;
    const poses = [0, 20, 40].map((far) => swayOf({ ...walking, walked: walking.walked + far }));
    expect(new Set(poses.map((pose) => pose.y)).size).toBe(3);
    for (const { y, turn } of poses) {
      expect(Math.abs(y)).toBeLessThan(8);
      expect(Math.abs(turn)).toBeLessThan(0.08);
    }
    expect(swayOf(start().human)).toMatchObject({ x: 0, y: -0, turn: 0, scaleX: 1 });
  });
});

describe('the hands', () => {
  it('walk with a finger on the left or the right half', () => {
    const hands = createHands();
    expect(hands.direction()).toBe(0);
    hands.press('finger 1', 1);
    expect(hands.direction()).toBe(1);
    hands.press('finger 1', -1);
    expect(hands.direction()).toBe(-1);
    hands.release('finger 1');
    expect(hands.direction()).toBe(0);
  });

  it('the newest one counts, and the older one comes back', () => {
    const hands = createHands();
    hands.press('ArrowRight', 1);
    hands.press('ArrowLeft', -1);
    expect(hands.direction()).toBe(-1);
    hands.press('ArrowRight', 1); // Only held longer.
    expect(hands.direction()).toBe(-1);
    hands.release('ArrowLeft');
    expect(hands.direction()).toBe(1);
    hands.releaseAll();
    expect(hands.direction()).toBe(0);
  });
});
