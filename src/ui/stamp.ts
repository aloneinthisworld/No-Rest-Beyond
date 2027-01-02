import type { Box } from './screen';

type Pen = CanvasRenderingContext2D;

/** Everything that takes many strokes is painted once for each size, sharp enough for a phone, and then only copied. */
const ready = new Map<string, HTMLCanvasElement>();
const SHARP = 2.5;
/** Room around a drawing for its shadow, in game pixels. */
const ROOM = 8;
/** More than this would fill the memory of a phone. Then the oldest one goes. */
const MOST = 90;

/** Paints with the corner of the box at 0, 0. Gives back false where nothing can be painted, like in a test. */
export function stamp(ctx: Pen, name: string, { x, y, width, height }: Box, paint: (pen: Pen) => void): boolean {
  if (typeof document === 'undefined') return false;
  const key = `${name} ${width} ${height}`;
  let done = ready.get(key);
  if (!done) {
    done = document.createElement('canvas');
    done.width = Math.ceil((width + 2 * ROOM) * SHARP);
    done.height = Math.ceil((height + 2 * ROOM) * SHARP);
    const pen = done.getContext('2d')!;
    pen.imageSmoothingQuality = 'high';
    pen.scale(SHARP, SHARP);
    pen.translate(ROOM, ROOM);
    paint(pen);
    if (ready.size >= MOST) ready.delete(ready.keys().next().value!);
    ready.set(key, done);
  }
  ctx.drawImage(done, x - ROOM, y - ROOM, done.width / SHARP, done.height / SHARP);
  return true;
}

/** Colours from one place to another, like [0, 'red'], [1, 'black']. */
export function blend(pen: Pen, [x0, y0, x1, y1]: number[], ...stops: [number, string][]): CanvasGradient {
  const colors = pen.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) colors.addColorStop(at, color);
  return colors;
}

/** Soft light around a point. */
export function shine(ctx: Pen, x: number, y: number, size: number, color: string): void {
  if (size <= 0) return;
  // One light for each colour, copied in every size.
  const side = 128;
  const key = `shine ${color}`;
  if (typeof document === 'undefined') return;
  let light = ready.get(key);
  if (!light) {
    light = document.createElement('canvas');
    light.width = light.height = side;
    const pen = light.getContext('2d')!;
    const colors = pen.createRadialGradient(side / 2, side / 2, 0, side / 2, side / 2, side / 2);
    for (const [at, strength] of [[0, 1], [0.25, 0.62], [0.55, 0.2], [1, 0]]) {
      colors.addColorStop(at, color + Math.round(strength * 255).toString(16).padStart(2, '0'));
    }
    pen.fillStyle = colors;
    pen.fillRect(0, 0, side, side);
    ready.set(key, light);
  }
  ctx.drawImage(light, x - size, y - size, 2 * size, 2 * size);
}
