import { COLORS, fillBox } from './draw';
import type { Pose } from './moves';
import { REST } from './moves';
import type { Point } from './screen';

/** At this height, in game pixels, a shadow is at its smallest. */
const HIGH = 120;
/** How much of its size and darkness is lost up there. */
const LOST = { size: 0.5, alpha: 0.7 };
/** Several thin ovals on top of each other make a soft edge. */
const LAYERS = 7;
const LAYER_ALPHA = 0.17;
/** The oval is this flat, because we look at it from the side. */
const FLATNESS = 0.085;

/** The floor begins a little behind the feet and fades towards the player. */
const FLOOR_BEHIND = 10;
const FLOOR_DEPTH = 62;

export interface Shadow {
  /** Forward, in game pixels. */
  x: number;
  size: number;
  alpha: number;
}

export function shadowOf({ x, y, alpha }: Pose): Shadow {
  const lift = Math.min(1, Math.max(0, -y / HIGH));
  return { x, size: 1 - LOST.size * lift, alpha: alpha * (1 - LOST.alpha * lift) };
}

/** Draws a soft oval on the ground. The width is that of the body above it. */
export function drawShadow(ctx: CanvasRenderingContext2D, feet: Point, width: number, pose: Pose = REST): void {
  const { x, size, alpha } = shadowOf(pose);
  ctx.save();
  ctx.globalAlpha *= LAYER_ALPHA * alpha;
  ctx.fillStyle = COLORS.shadow;
  for (let layer = 1; layer <= LAYERS; layer++) {
    const radius = (width / 2) * size * (0.55 + (0.55 * layer) / LAYERS);
    ctx.beginPath();
    ctx.ellipse(feet.x + x, feet.y, radius, radius * 2 * FLATNESS, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

/** A faint floor. Without some light on it, nobody could see a shadow. */
export function drawFloor(ctx: CanvasRenderingContext2D, x: number, ground: number, width: number): void {
  ctx.save();
  for (let row = 0; row < FLOOR_DEPTH; row++) {
    ctx.globalAlpha = (1 - row / FLOOR_DEPTH) ** 1.5;
    fillBox(ctx, { x, y: ground - FLOOR_BEHIND + row, width, height: 1 }, COLORS.ground);
  }
  ctx.restore();
}
