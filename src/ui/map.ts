import { MAP, ROADS } from '../data/map';
import { MAP_TEXTS } from '../data/texts';
import { COLORS, text } from './draw';
import { backdrop, header, panel } from './kit';
import { drawGlow } from './lights';
import { GAME_WIDTH } from './screen';
import type { Box } from './screen';

export interface MapView {
  /** The zone where the pair is. */
  here: string;
  chosen: string;
  /** Zones with a lamp that was used. */
  lit: string[];
  /** Two lines about the chosen place. */
  lines: string[];
}

const FRAME: Box = { x: 10, y: 6, width: GAME_WIDTH - 20, height: 432 };
const SIZE = 88;
/** Bigger than the drawn point, for thumbs. */
export const pointBox = (n: number): Box => ({ x: MAP[n].x - SIZE / 2, y: MAP[n].y - SIZE / 2, width: SIZE, height: SIZE });

export function drawMap(ctx: CanvasRenderingContext2D, { here, chosen, lit, lines }: MapView, time: number): void {
  backdrop(ctx);
  panel(ctx, FRAME);
  header(ctx, { x: FRAME.x + 8, y: FRAME.y + 8, width: FRAME.width - 16, height: 46 });
  text(ctx, MAP_TEXTS.title, GAME_WIDTH / 2, 38, 30, COLORS.open);
  for (const road of ROADS) {
    drawRoad(ctx, road, 13, COLORS.shadow);
    drawRoad(ctx, road, 7, COLORS.road);
  }
  text(ctx, MAP_TEXTS.upper, 344, 92, 19, COLORS.dim);
  text(ctx, MAP_TEXTS.lower, 344, 412, 19, COLORS.dim);
  MAP.forEach(({ zone, x, y }) => {
    const known = zone === here || lit.includes(zone);
    if (lit.includes(zone)) drawGlow(ctx, x, y, 44, 0.8 + 0.2 * Math.sin(time / 500));
    circle(ctx, x, y, 17, COLORS.night, known ? COLORS.open : COLORS.edge);
    if (lit.includes(zone)) circle(ctx, x, y, 8, COLORS.open);
    if (zone === chosen) ring(ctx, x, y, 25, COLORS.bone);
    if (zone === here) {
      const hop = 3 * Math.sin(time / 300);
      ctx.fillStyle = COLORS.bone;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 46 + hop);
      ctx.lineTo(x + 9, y - 46 + hop);
      ctx.lineTo(x, y - 32 + hop);
      ctx.fill();
    }
  });
  lines.forEach((line, n) => text(ctx, line, 24, 474 + n * 32, n === 0 ? 26 : 20, n === 0 ? COLORS.open : COLORS.bone, 'left'));
}

function drawRoad(ctx: CanvasRenderingContext2D, road: number[], width: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(MAP[road[0]].x, MAP[road[0]].y);
  // The road bends in the middle between two points, so that it looks walked and not drawn with a ruler.
  for (let n = 1; n < road.length; n++) {
    const from = MAP[road[n - 1]];
    const to = MAP[road[n]];
    ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + (n % 2 === 0 ? 14 : -14), to.x, to.y);
  }
  ctx.stroke();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, edge?: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, 2 * Math.PI);
  ctx.fill();
  if (edge) ring(ctx, x, y, size, edge);
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, 2 * Math.PI);
  ctx.stroke();
}
