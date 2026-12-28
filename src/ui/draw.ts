import type { Box } from './screen';

export const COLORS = {
  night: '#0d0b0e',
  bone: '#d9cbb0',
  dim: '#7d7466',
  ground: '#3a332c',
  shadow: '#000000',
  panel: '#2a2420',
  panelDim: '#17140f',
  edge: '#8a6a3c',
  health: '#a83232',
  danger: '#d8463c',
  energy: '#3f74b5',
  empty: '#241d1a',
  open: '#e0b04a',
  better: '#7fb069',
  viktor: '#5b7391',
  rose: '#b5722f',
  soraya: '#75537f',
  dexter: '#8b9099',
  enemy: '#6d4a45',
  golden: '#c9963a',
  breath: '#8f8a86',
  slowed: '#5d6c80',
  flash: '#ffffff',
};

/** Lora has a free licence, see src/font. Until it is loaded, another serif font is used. */
export const FONT = 'Lora, Georgia, serif';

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
  ctx.fillStyle = color;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(words, x, y);
}
