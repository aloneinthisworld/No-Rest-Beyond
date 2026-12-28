import { describe, expect, it } from 'vitest';
import { AGAIN_BOX, BIG_BOXES, SETTINGS_BOX, SPEED_BOX, WORLD_BACK_BOX, buttonBox } from '../src/ui/buttons';
import { BUTTON, PANEL, buttonPieces, panelCorner, tiles } from '../src/ui/pieces';

const BOXES = [buttonBox(0), SPEED_BOX, WORLD_BACK_BOX, AGAIN_BOX, SETTINGS_BOX, BIG_BOXES[0]];

describe('a painted button of any width', () => {
  it.each(BOXES.map((box) => [box.width, box.height]))('%i x %i is covered from end to end, and nothing sticks out', (width, height) => {
    const pieces = buttonPieces(width, height);
    const scale = height / BUTTON.body;
    let covered = 0;
    for (const { x, wide } of [...pieces].sort((a, b) => a.x - b.x)) {
      expect(x).toBeLessThanOrEqual(covered + 0.01);
      covered = Math.max(covered, x + wide * scale);
    }
    expect(Math.min(...pieces.map(({ x }) => x))).toBe(0);
    expect(covered).toBeCloseTo(width, 5);
  });

  it('keeps both ends as they are painted, in a short and in a long one', () => {
    const ends = (width: number) => buttonPieces(width, 84).slice(-2).map(({ from, wide }) => [from, wide]);
    expect(ends(177)).toEqual(ends(580));
    expect(ends(580)).toEqual([[0, BUTTON.end], [BUTTON.width - BUTTON.end, BUTTON.end]]);
  });

  it('has the ornament in the middle only when there is room for it', () => {
    const middle = (width: number) => buttonPieces(width, 84).filter(({ from }) => from === BUTTON.ornament[0]);
    expect(middle(177)).toEqual([]);
    const [{ x, wide }] = middle(580);
    expect(x + (wide * 84) / BUTTON.body / 2).toBeCloseTo(290);
  });
});

describe('a painted panel', () => {
  it('has corners of the same size, however long it is', () => {
    expect(panelCorner(560, 350)).toEqual(panelCorner(300, 200));
    expect(panelCorner(300, 200)).toBeCloseTo(PANEL.corner * PANEL.scale);
  });

  it('a low one shows less of its corners instead of squeezing them', () => {
    expect(panelCorner(560, 70)).toBeLessThan(PANEL.corner * PANEL.scale);
    expect(panelCorner(560, 70)).toBeGreaterThanOrEqual(35);
  });
});

it('every second tile is turned around, so that the neighbours always fit', () => {
  expect(tiles(10, 60, 20)).toEqual([
    { at: 10, turned: false },
    { at: 30, turned: true },
    { at: 50, turned: false },
  ]);
});
