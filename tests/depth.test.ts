import { describe, expect, it } from 'vitest';
import { DEPTH } from '../src/data/depth';
import type { LayerId } from '../src/data/depth';
import { cameraAt, dustAt, frameRate, shiftOf } from '../src/ui/depth';
import { GAME_HEIGHT, GAME_WIDTH } from '../src/ui/screen';

const times = Array.from({ length: 400 }, (_, i) => i * 100);

describe('the depth tricks', () => {
  it('what is far moves less than what is near', () => {
    const time = times.find((t) => Math.abs(cameraAt(t)) > DEPTH.sway * 0.9)!;
    const moved = (['far', 'near', 'heroes', 'front'] as LayerId[]).map((id) => Math.abs(shiftOf(id, time)));
    expect(moved).toEqual([...moved].sort((a, b) => a - b));
    expect(new Set(moved).size).toBe(4);
  });

  it('no layer ever shows its edge', () => {
    for (const id of Object.keys(DEPTH.speeds) as LayerId[]) {
      for (const time of times) expect(Math.abs(shiftOf(id, time))).toBeLessThan(DEPTH.margin);
    }
  });

  it('40 specks of dust fly slowly and stay near the screen', () => {
    expect(DEPTH.dust).toBe(40);
    for (let i = 0; i < DEPTH.dust; i++) {
      const [a, b] = [dustAt(i, 5000), dustAt(i, 5016)];
      expect(a.x).toBeGreaterThanOrEqual(-20);
      expect(a.x).toBeLessThanOrEqual(GAME_WIDTH + 20);
      expect(a.y).toBeGreaterThanOrEqual(-20);
      expect(a.y).toBeLessThanOrEqual(GAME_HEIGHT + 20);
      if (Math.abs(a.x - b.x) < 500 && Math.abs(a.y - b.y) < 300) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1);
    }
  });

  it('the frame rate comes from the times of the last frames', () => {
    expect(frameRate([])).toBe(0);
    expect(frameRate([0, 20, 40, 60])).toBe(50);
  });
});
