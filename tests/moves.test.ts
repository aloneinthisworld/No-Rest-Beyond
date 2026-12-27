import { describe, expect, it } from 'vitest';
import { MOVES } from '../src/data/moves';
import type { MoveId } from '../src/data/moves';
import { REST, poseAt } from '../src/ui/moves';

const IDS = Object.keys(MOVES) as MoveId[];
const all = (id: MoveId) => Array.from({ length: 101 }, (_, i) => poseAt(id, (MOVES[id].time * i) / 100));

describe('the seven moves', () => {
  it('each take less than half a second', () => {
    expect(IDS).toEqual(['lunge', 'recoil', 'jump', 'shake', 'sink', 'fade', 'spin']);
    for (const id of IDS) expect(MOVES[id].time).toBeLessThan(500);
  });

  it.each(IDS)('%s begins at rest and never jumps from one place to another', (id) => {
    const poses = all(id);
    for (const [key, value] of Object.entries(REST)) {
      expect(poses[0][key as keyof typeof REST]).toBeCloseTo(value);
    }
    poses.slice(1).forEach((pose, i) => {
      expect(Math.hypot(pose.x - poses[i].x, pose.y - poses[i].y)).toBeLessThan(8);
      expect(Math.abs(pose.turn - poses[i].turn)).toBeLessThan(0.1);
      expect(Math.abs(pose.alpha - poses[i].alpha)).toBeLessThan(0.1);
    });
  });

  it('five of them end where they began, and sink and fade end with nobody there', () => {
    for (const id of IDS) {
      const end = poseAt(id, MOVES[id].time);
      if (id === 'sink' || id === 'fade') expect(end.alpha).toBe(0);
      else for (const [key, value] of Object.entries(REST)) expect(end[key as keyof typeof REST]).toBeCloseTo(value);
      expect(poseAt(id, MOVES[id].time * 5)).toEqual(end);
    }
  });

  it('go the right way', () => {
    const { max, min } = Math;
    expect(max(...all('lunge').map((p) => p.x))).toBeCloseTo(MOVES.lunge.size);
    expect(min(...all('recoil').map((p) => p.x))).toBeCloseTo(-MOVES.recoil.size, 0);
    expect(min(...all('jump').map((p) => p.y))).toBeCloseTo(-MOVES.jump.size);
    expect(max(...all('sink').map((p) => p.y))).toBeCloseTo(MOVES.sink.size);
    expect(min(...all('spin').map((p) => p.scaleX))).toBeCloseTo(-1, 1);
    const shake = all('shake').map((p) => p.x);
    expect(max(...shake)).toBeGreaterThan(3);
    expect(min(...shake)).toBeLessThan(-3);
  });
});
