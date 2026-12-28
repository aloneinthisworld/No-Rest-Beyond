import { FIGHT_TEXTS, SETTING_TEXTS } from '../data/texts';
import { HIGHEST, LOUDEST } from '../save/settings';
import type { Settings } from '../save/settings';
import { buttonBox } from '../ui/buttons';
import { COLORS, fillBox, text } from '../ui/draw';
import { button, panel } from '../ui/kit';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import type { Panel } from './panel';
import type { App } from './scene';

const BACK_BOX: Box = { ...buttonBox(4), y: 446 };
const VOLUMES = ['music', 'sounds', 'voices'] as const;
const CHOICES = ['textSpeed', 'textSize', 'shake', 'fast'] as const;
const NAMES = [...VOLUMES, ...CHOICES];
const HEIGHT = 84;
const TOP = 88;

const volumeBox = (n: number): Box => ({ x: 34, y: TOP + n * (HEIGHT + 4), width: 430, height: HEIGHT });
const choiceBox = (n: number): Box => ({ x: 496, y: TOP + n * (HEIGHT + 4), width: 430, height: HEIGHT });
/** The part of a volume row where a finger chooses how loud. */
const barBox = (n: number): Box => ({ x: 170, y: volumeBox(n).y + 30, width: 260, height: 24 });

/** Every change works at once and stays on this device. */
export function createSettings({ settings, set }: App, close: () => void): Panel {
  /** For the keys: which setting the arrows change. Null until a key is pressed. */
  let chosen: number | null = null;

  function change(name: keyof Settings, by: number): void {
    const value = settings[name];
    if (typeof value === 'boolean') set(name, !value);
    else set(name, Math.min(HIGHEST[name as keyof typeof HIGHEST], Math.max(0, value + by)));
  }
  /** A tap goes to the next value, and after the last one to the first. */
  function next(name: (typeof CHOICES)[number]): void {
    const value = settings[name];
    set(name, typeof value === 'boolean' ? !value : (value + 1) % (HIGHEST[name as 'textSpeed'] + 1));
  }
  const words = (name: (typeof CHOICES)[number]) => {
    const value = settings[name];
    return SETTING_TEXTS.values[name][Number(value)];
  };

  return {
    draw(ctx) {
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      text(ctx, SETTING_TEXTS.title, GAME_WIDTH / 2, 44, 36, COLORS.open);
      panel(ctx, { x: 22, y: TOP - 8, width: 454, height: 4 * (HEIGHT + 4) + 8 });
      panel(ctx, { x: 484, y: TOP - 8, width: 454, height: 4 * (HEIGHT + 4) + 8 });
      VOLUMES.forEach((name, n) => {
        const { x, y } = volumeBox(n);
        text(ctx, SETTING_TEXTS.names[name], x + 18, y + HEIGHT / 2, 24, chosen === n ? COLORS.open : COLORS.bone, 'left');
        drawVolume(ctx, barBox(n), settings[name]);
      });
      CHOICES.forEach((name, n) => {
        const box = choiceBox(n);
        const isChosen = chosen === n + VOLUMES.length;
        text(ctx, SETTING_TEXTS.names[name], box.x + 18, box.y + HEIGHT / 2, 24, isChosen ? COLORS.open : COLORS.bone, 'left');
        button(ctx, { ...box, x: box.x + 220, width: 200 }, words(name), true);
      });
      button(ctx, BACK_BOX, FIGHT_TEXTS.back, true);
    },
    down(point) {
      if (isInside(point, BACK_BOX)) return close();
      VOLUMES.forEach((name, n) => {
        const { x, width } = barBox(n);
        // The whole row counts, so that silence and full are easy to reach.
        const row = volumeBox(n);
        if (!isInside(point, { ...row, x: x - 30, width: width + 64 })) return;
        const part = Math.min(1, Math.max(0, (point.x - x) / width));
        set(name, Math.round(part * LOUDEST));
      });
      CHOICES.forEach((name, n) => {
        if (isInside(point, choiceBox(n))) next(name);
      });
    },
    key(code) {
      if (code === 'Escape' || code === 'Enter') close();
      else if (code === 'ArrowDown') chosen = chosen === null ? 0 : (chosen + 1) % NAMES.length;
      else if (code === 'ArrowUp') chosen = chosen === null ? 0 : (chosen + NAMES.length - 1) % NAMES.length;
      else if (code === 'ArrowLeft' || code === 'ArrowRight') change(NAMES[(chosen ??= 0)], code === 'ArrowLeft' ? -1 : 1);
    },
  };
}

function drawVolume(ctx: CanvasRenderingContext2D, { x, y, width, height }: Box, value: number): void {
  const part = width / LOUDEST;
  for (let n = 0; n < LOUDEST; n++) {
    const box = { x: x + n * part + 2, y, width: part - 4, height };
    fillBox(ctx, box, COLORS.edge);
    fillBox(ctx, { x: box.x + 1, y: y + 1, width: box.width - 2, height: height - 2 }, n < value ? COLORS.open : COLORS.empty);
  }
}
