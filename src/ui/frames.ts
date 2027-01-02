import { COLORS, fillBox, text } from './draw';
import { drawFace } from './faces';
import { bar, fitText } from './kit';
import type { Picture } from './pictures';
import type { Box, Point } from './screen';
import { blend, shine, stamp } from './stamp';

export interface UnitView {
  /** A hero like rose, or the name of a painting like enemy_thornboar_idle. */
  who: string;
  name: string;
  level: number;
  picture: Picture | null;
  /** The body without a painting. */
  color: string;
  health: number;
  maxHealth: number;
  /** Without it there is no second bar. */
  energy?: number;
  maxEnergy?: number;
  /** It is their turn. */
  active?: boolean;
  /** Golden enemies and bosses have a golden ring. */
  golden?: boolean;
  /** The face stands on the right, for the other side of the fight. */
  turned?: boolean;
}

const FACE = 74;
/** The bars begin behind the edge of the round face. */
const BARS = 66;
export const FRAME_HEIGHT = 84;

/** The place of the three rows beside the face, in the game. */
function rowsOf({ x, y, width }: Box, turned: boolean): Record<'name' | 'health' | 'energy', Box> {
  const left = turned ? x + 5 : x + BARS + 8;
  const wide = width - BARS - 13;
  return {
    name: { x: left, y: y + 6, width: wide, height: 22 },
    health: { x: left, y: y + 33, width: wide, height: 16 },
    energy: { x: left, y: y + 54, width: wide, height: 16 },
  };
}

/** Where the energy of this frame is, so that two bars can leave their frames and become one. */
export const energyBox = (box: Box): Box => rowsOf(box, false).energy;

/** A round face, a name, and the bars beside them. */
export function unitFrame(ctx: CanvasRenderingContext2D, box: Box, view: UnitView): void {
  const { turned = false, golden = false, active = false, energy } = view;
  const rows = rowsOf(box, turned);
  const middle = { x: turned ? box.x + box.width - FACE / 2 : box.x + FACE / 2, y: box.y + FACE / 2 };

  fillBox(ctx, { x: rows.name.x - 3, y: rows.name.y - 3, width: rows.name.width + 6, height: 28 }, COLORS.shadow);
  fillBox(ctx, { x: rows.name.x - 2, y: rows.name.y - 2, width: rows.name.width + 4, height: 26 }, golden ? '#a77b1e' : COLORS.edge);
  fillBox(ctx, rows.name, active ? '#4a3606' : '#191817');
  fillBox(ctx, { ...rows.name, height: 9 }, active ? '#6a4f0c' : '#2b2927');
  const edge = 14;
  const room = rows.name.width - 2 * edge;
  text(ctx, view.name, rows.name.x + rows.name.width / 2, rows.name.y + 12, fitText(ctx, view.name, room, 18), COLORS.open);
  bar(ctx, rows.health, view.health, view.maxHealth, COLORS.health);
  if (energy !== undefined) bar(ctx, rows.energy, energy, view.maxEnergy ?? 100, COLORS.energy);

  if (active) shine(ctx, middle.x, middle.y, FACE * 0.85, COLORS.open);
  const inside = FACE / 2 - 5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(middle.x, middle.y, inside, 0, 2 * Math.PI);
  ctx.clip();
  drawFace(ctx, view.who, view.picture, { x: middle.x - inside, y: middle.y - inside, width: 2 * inside, height: 2 * inside }, view.color);
  ctx.restore();
  ring(ctx, middle, FACE / 2, golden || active);
  const badge = { x: middle.x + (turned ? 24 : -24), y: middle.y + 31 };
  ctx.fillStyle = '#0b0a09';
  ctx.beginPath();
  ctx.arc(badge.x, badge.y, 12, 0, 2 * Math.PI);
  ctx.fill();
  ring(ctx, badge, 14, golden);
  text(ctx, String(view.level), badge.x, badge.y + 1, 15, COLORS.open);
}

/** A metal ring, lit from the upper left. */
export function ring(ctx: CanvasRenderingContext2D, { x, y }: Point, size: number, golden: boolean): void {
  const box = { x: x - size, y: y - size, width: 2 * size, height: 2 * size };
  stamp(ctx, golden ? 'gold ring' : 'ring', box, (pen) => {
    const thick = Math.max(4, size * 0.15);
    const circle = (radius: number, line: number, color: string | CanvasGradient) => {
      pen.beginPath();
      pen.arc(size, size, radius, 0, 2 * Math.PI);
      pen.lineWidth = line;
      pen.strokeStyle = color;
      pen.stroke();
    };
    const colors = golden ? ['#ffe08a', '#c08a1e', '#5a3a06'] : ['#c6c3bb', '#6d6c6a', '#2c2c2f'];
    circle(size - thick / 2, thick + 3, '#050505');
    circle(size - thick / 2, thick, blend(pen, [0, 0, 2 * size, 2 * size], [0, colors[0]], [0.5, colors[1]], [1, colors[2]]));
    circle(size - thick, 1.5, 'rgba(0, 0, 0, 0.8)');
  });
}
