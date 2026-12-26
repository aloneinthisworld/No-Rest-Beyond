import { describe, expect, it } from 'vitest';
import { fitScreen } from '../src/ui/screen';

describe('fitting the game to the screen', () => {
  it('keeps 960 x 540 when the screen is exactly that size', () => {
    expect(fitScreen(960, 540)).toEqual({ width: 960, height: 540 });
  });

  it('uses the full height on a wide phone', () => {
    expect(fitScreen(844, 270)).toEqual({ width: 480, height: 270 });
  });

  it('uses the full width on a tablet', () => {
    expect(fitScreen(1920, 1440)).toEqual({ width: 1920, height: 1080 });
  });
});
