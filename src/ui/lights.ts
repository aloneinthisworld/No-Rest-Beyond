import { COLORS } from './draw';

/** Warm light that grows and fades around a point. Strength goes from 0 to 1. */
export function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, strength: number, color = COLORS.open): void {
  ctx.save();
  ctx.fillStyle = color;
  // Many thin rings instead of a gradient: soft enough, and the same on every phone.
  for (let ring = 12; ring > 0; ring--) {
    ctx.globalAlpha = strength * 0.045;
    ctx.beginPath();
    ctx.arc(x, y, (size * ring) / 12, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}
