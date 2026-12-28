import { COLORS } from './draw';

/** The shine of a golden enemy: light behind it, and small sparks that rise. Feet is where it stands. */
export function drawGoldLight(ctx: CanvasRenderingContext2D, x: number, ground: number, height: number, time: number): void {
  drawGlow(ctx, x, ground - height / 2, height * 1.05, 1.2 + 0.3 * Math.sin(time / 300));
}

export function drawSparks(ctx: CanvasRenderingContext2D, x: number, ground: number, width: number, height: number, time: number): void {
  ctx.save();
  ctx.fillStyle = '#ffe9a8';
  for (let n = 0; n < 9; n++) {
    const part = (time / 1700 + n * 0.37) % 1;
    const size = 3.5 * Math.sin(Math.PI * part);
    const sway = Math.sin(time / 420 + n * 2) * 8;
    ctx.globalAlpha = Math.sin(Math.PI * part);
    ctx.beginPath();
    ctx.arc(x + (((n * 0.618) % 1) - 0.5) * width * 1.15 + sway, ground - part * height * 1.15, size, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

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
