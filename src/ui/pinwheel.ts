import { COLORS } from './draw';

const WINGS = ['#b5722f', '#8b9099', '#5b7391', '#75537f'];

/** A paper pinwheel on its stick, until the painted one exists. It turns once in eight seconds. */
export function drawPinwheel(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, turnTime = 8000): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = COLORS.edge;
  ctx.fillRect(-2, 0, 4, size * 2.1);
  ctx.rotate((2 * Math.PI * time) / turnTime);
  for (const color of WINGS) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.lineTo(size * 0.72, -size * 0.72);
    ctx.closePath();
    ctx.fill();
    // The folded side of the paper is darker.
    ctx.fillStyle = 'rgba(13, 11, 14, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.lineTo(size * 0.36, -size * 0.36);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.open;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.11, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
