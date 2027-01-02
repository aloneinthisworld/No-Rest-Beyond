import type { Box } from './screen';

export const COLORS = {
  night: '#0d0b0e',
  bone: '#f4efe2',
  dim: '#a19c92',
  ground: '#3a332c',
  shadow: '#000000',
  button: '#8c0a08',
  panel: '#0d0d0e',
  panelDim: '#1b1a19',
  edge: '#77767a',
  health: '#12a412',
  danger: '#ff5a44',
  energy: '#c9b414',
  empty: '#1a1a1a',
  open: '#ffc21a',
  better: '#3fe03a',
  viktor: '#5b7391',
  rose: '#b5722f',
  soraya: '#75537f',
  dexter: '#8b9099',
  enemy: '#6d4a45',
  golden: '#c9963a',
  breath: '#8f8a86',
  slowed: '#5d6c80',
  flash: '#ffffff',
  road: '#9a7442',
};

/** Marcellus has a free licence, see src/font. Until it is loaded, another serif font is used. */
export const FONT = 'Marcellus, Georgia, serif';

export function fillBox(ctx: CanvasRenderingContext2D, box: Box, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(box.x, box.y, box.width, box.height);
}

export function text(
  ctx: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  size: number,
  color = COLORS.bone,
  align: CanvasTextAlign = 'center',
): void {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  outline(ctx, words, x, y, size);
  // The font has no bold letters, so a thin line of the same colour makes them stronger.
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.025;
  ctx.strokeText(words, x, y);
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
}

/** A dark edge around the letters, so that they can be read on any picture. */
export function outline(ctx: CanvasRenderingContext2D, words: string, x: number, y: number, size: number): void {
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2.5, size * 0.15);
  ctx.strokeStyle = COLORS.shadow;
  ctx.strokeText(words, x, y);
}
