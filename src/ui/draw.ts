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
  viktor: '#5b7391',
  rose: '#b5722f',
  soraya: '#75537f',
  dexter: '#8b9099',
  enemy: '#6d4a45',
  breath: '#8f8a86',
  flash: '#ffffff',
};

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
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(words, x, y);
}

export function bar(
  ctx: CanvasRenderingContext2D,
  box: Box,
  value: number,
  max: number,
  color: string,
): void {
  fillBox(ctx, box, COLORS.empty);
  fillBox(ctx, { ...box, width: (box.width * value) / max }, color);
  text(ctx, `${value} / ${max}`, box.x + box.width / 2, box.y + box.height / 2 + 1, 15);
}

export function button(ctx: CanvasRenderingContext2D, box: Box, label: string, usable: boolean): void {
  fillBox(ctx, box, usable ? COLORS.panel : COLORS.panelDim);
  ctx.strokeStyle = usable ? COLORS.edge : COLORS.ground;
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2);
  text(ctx, label, box.x + box.width / 2, box.y + box.height / 2, 26, usable ? COLORS.bone : COLORS.dim);
}
