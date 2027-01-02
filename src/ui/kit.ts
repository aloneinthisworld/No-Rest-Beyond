import { COLORS, FONT, fillBox, text } from './draw';
import type { Picture, Pictures } from './pictures';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from './screen';
import type { Box, Point } from './screen';
import { blend, stamp } from './stamp';

type Pen = CanvasRenderingContext2D;

/** The pictures of the icons. While one is missing, its frame stays empty. */
let pictures: Pictures = () => null;
/** Where a finger or the mouse is down, so that a button can answer at once. */
let touched: Point | null = null;

export function useKit(painted: Pictures): void {
  pictures = painted;
}

export function touch(point: Point | null): void {
  touched = point;
}

/** Red, in a frame of dark metal, with gold letters. */
export function button(ctx: Pen, box: Box, label: string, usable: boolean): void {
  const pressed = usable && touched !== null && isInside(touched, box);
  const state = !usable ? 'disabled' : pressed ? 'pressed' : 'normal';
  if (!stamp(ctx, `button ${state}`, box, (pen) => paintButton(pen, box, state))) {
    plainBox(ctx, box, usable && !pressed ? COLORS.button : COLORS.panelDim, COLORS.edge);
  }
  const y = box.y + box.height / 2 + (pressed ? 3 : 0);
  const size = fitText(ctx, label, box.width - 30, 26);
  text(ctx, label, box.x + box.width / 2, y, size, usable ? COLORS.open : COLORS.dim);
}

/** Black stone in a frame of worn metal. Any size. */
export function panel(ctx: Pen, box: Box): void {
  if (!stamp(ctx, 'panel', box, (pen) => paintPanel(pen, box))) plainBox(ctx, box, COLORS.panel, COLORS.edge);
}

/** The strip of leather at the top of a panel, where its title stands. */
export function header(ctx: Pen, box: Box): void {
  if (stamp(ctx, 'header', box, (pen) => paintHeader(pen, box))) return;
  fillBox(ctx, box, COLORS.panelDim);
}

/** A flat place cut into a panel, for one row of a list. */
export function slot(ctx: Pen, { x, y, width, height }: Box, chosen = false): void {
  fillBox(ctx, { x, y, width, height }, chosen ? '#3a2a08' : '#141414');
  fillBox(ctx, { x, y, width, height: 2 }, '#050505');
  fillBox(ctx, { x, y: y + height - 1, width, height: 1 }, '#3d3c3a');
  if (!chosen) return;
  ctx.strokeStyle = COLORS.open;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

/** Darkness between the world and a window in front of it. */
export function backdrop(ctx: Pen, strength = 0.62): void {
  ctx.save();
  ctx.globalAlpha = strength;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.shadow);
  ctx.restore();
}

/** A bright bar that looks round. Without words it is only a bar. */
export function bar(ctx: Pen, box: Box, value: number, max: number, color: string, size = Math.min(16, box.height * 0.84)): void {
  const { x, y, width, height } = box;
  const full = Math.max(0, Math.min(1, value / max)) * width;
  fillBox(ctx, { x: x - 3, y: y - 3, width: width + 6, height: height + 6 }, COLORS.shadow);
  fillBox(ctx, { x: x - 2, y: y - 2, width: width + 4, height: height + 4 }, COLORS.edge);
  fillBox(ctx, { x: x - 1, y: y - 1, width: width + 2, height: height + 2 }, COLORS.shadow);
  fillBox(ctx, box, COLORS.empty);
  fillBox(ctx, { ...box, width: full }, color);
  ctx.save();
  const layer = (from: number, to: number, alpha: number, shade: string) => {
    ctx.globalAlpha = alpha;
    fillBox(ctx, { x, y: y + height * from, width: full, height: height * (to - from) }, shade);
  };
  // Light from above, and darker towards the bottom.
  layer(0, 0.5, 0.16, COLORS.flash);
  layer(0.14, 0.36, 0.28, COLORS.flash);
  layer(0.6, 1, 0.24, COLORS.shadow);
  layer(0.82, 1, 0.26, COLORS.shadow);
  ctx.restore();
  if (size > 0) text(ctx, `${value} / ${max}`, x + width / 2, y + height / 2 + 1, size, COLORS.flash);
}

/** A square picture that fills its metal frame. Without a picture, the place is empty and dark. */
export function icon(ctx: Pen, box: Box, name: string): void {
  const inside = { x: box.x + 3, y: box.y + 3, width: box.width - 6, height: box.height - 6 };
  fillBox(ctx, box, COLORS.shadow);
  const picture = pictures(name);
  if (picture) fillWith(ctx, picture, inside);
  else fillBox(ctx, inside, COLORS.panelDim);
  stamp(ctx, 'icon', box, (pen) => paintIconFrame(pen, box));
}

/** The middle of a picture, as big as the box. Nothing is stretched. */
function fillWith(ctx: Pen, { image, width, height }: Picture, box: Box): void {
  const scale = Math.max(box.width / width, box.height / height);
  const [w, h] = [box.width / scale, box.height / scale];
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h, box.x, box.y, box.width, box.height);
}

/** The biggest letters, up to this size, with which the words are not wider than the room. */
export function fitText(ctx: Pen, words: string, room: number, size: number): number {
  ctx.save();
  ctx.font = `${size}px ${FONT}`;
  const { width } = ctx.measureText(words);
  ctx.restore();
  return width > room ? Math.floor((size * room) / width) : size;
}

function plainBox(ctx: Pen, box: Box, color: string, edge: string): void {
  fillBox(ctx, box, color);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2);
}

// ---- Painting. Everything below happens once for each size. ----

/** The same number for the same n every time, from 0 to 1. */
const some = (n: number) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1);

/** A box whose corners are cut off. */
function cutBox(pen: Pen, grow: number, width: number, height: number, cut: number): void {
  const [l, t, r, b] = [grow, grow, width - grow, height - grow];
  const c = Math.max(1, cut - grow * 0.45);
  pen.beginPath();
  const points = [[l + c, t], [r - c, t], [r, t + c], [r, b - c], [r - c, b], [l + c, b], [l, b - c], [l, t + c]];
  points.forEach(([x, y], n) => (n === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
  pen.closePath();
}

/** Worn metal around the edge, lit from above. Leaves the inside free. */
function paintFrame(pen: Pen, width: number, height: number, thick: number, cut: number, light = '#8d8c88', dark = '#35353a'): void {
  pen.save();
  pen.shadowColor = 'rgba(0, 0, 0, 0.75)';
  pen.shadowBlur = 10;
  pen.shadowOffsetY = 4;
  cutBox(pen, 0, width, height, cut);
  pen.fillStyle = '#060606';
  pen.fill();
  pen.restore();

  cutBox(pen, 1.2, width, height, cut);
  pen.fillStyle = blend(pen, [0, 0, 0, height], [0, light], [Math.min(0.4, 16 / height), '#5d5d60'], [0.6, '#4a4a4e'], [1, dark]);
  pen.fill();
  pen.save();
  pen.clip();
  // Scratches and dents, only where the metal is.
  const count = Math.round((width + height) / 3);
  for (let n = 0; n < count; n++) {
    const along = some(n) * 2 * (width + height);
    const deep = some(n + 400) * thick;
    const [x, y] =
      along < width ? [along, deep] : along < 2 * width ? [along - width, height - deep] : along < 2 * width + height ? [deep, along - 2 * width] : [width - deep, along - 2 * width - height];
    const flat = along < 2 * width;
    pen.globalAlpha = 0.1 + 0.22 * some(n + 90);
    pen.fillStyle = n % 3 === 0 ? '#d8d6cf' : '#000000';
    const long = 2 + 9 * some(n + 7);
    pen.fillRect(x, y, flat ? long : 1, flat ? 1 : long);
  }
  pen.restore();

  // A line of light on the outer edge and a line of shadow on the inner one.
  cutBox(pen, 2, width, height, cut);
  pen.lineWidth = 1;
  pen.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  pen.stroke();
  cutBox(pen, thick - 0.6, width, height, cut);
  pen.lineWidth = 2;
  pen.strokeStyle = '#08080a';
  pen.stroke();
}

/** Soft spots of colour, each in its own place. */
function clouds(pen: Pen, width: number, height: number, count: number, biggest: number, colors: string[]): void {
  for (let n = 0; n < count; n++) {
    const [x, y, size] = [width * some(n + 1), height * some(n + 51), biggest * (0.25 + 0.75 * some(n + 11))];
    const cloud = pen.createRadialGradient(x, y, 0, x, y, size);
    cloud.addColorStop(0, colors[n % colors.length]);
    cloud.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pen.fillStyle = cloud;
    pen.fillRect(x - size, y - size, 2 * size, 2 * size);
  }
}

function paintButton(pen: Pen, { width, height }: Box, state: 'normal' | 'pressed' | 'disabled'): void {
  const thick = 7;
  const cut = 13;
  paintFrame(pen, width, height, thick, cut, state === 'disabled' ? '#5c5b59' : '#8d8c88');
  const reds: Record<typeof state, string[]> = {
    normal: ['#b3160f', '#8c0a08', '#560303'],
    pressed: ['#4a0202', '#6e0504', '#8a0b08'],
    disabled: ['#3d2927', '#2c1d1c', '#1d1313'],
  };
  const [top, middle, bottom] = reds[state];
  cutBox(pen, thick, width, height, cut);
  pen.fillStyle = blend(pen, [0, thick, 0, height - thick], [0, top], [0.48, middle], [1, bottom]);
  pen.fill();
  pen.save();
  pen.clip();
  // Painted by hand: soft spots of light and dark.
  clouds(pen, width, height, (width * height) / 300, 24, ['rgba(255, 90, 60, 0.13)', 'rgba(0, 0, 0, 0.16)']);
  pen.restore();
  // The edge of the red stone catches the light.
  cutBox(pen, thick + 3, width, height, cut);
  pen.lineWidth = 2;
  const lit = state === 'disabled' ? 0.12 : 0.5;
  const colors: [number, string][] = [[0, `rgba(255, 120, 90, ${lit})`], [0.5, 'rgba(120, 10, 5, 0.25)'], [1, 'rgba(0, 0, 0, 0.55)']];
  if (state === 'pressed') colors.forEach((stop, n) => (stop[1] = [colors[2][1], colors[1][1], 'rgba(255, 120, 90, 0.3)'][n]));
  pen.strokeStyle = blend(pen, [0, thick, 0, height - thick], ...colors);
  pen.stroke();
}

function paintPanel(pen: Pen, { width, height }: Box): void {
  const thick = 8;
  const cut = 14;
  paintFrame(pen, width, height, thick, cut);
  cutBox(pen, thick, width, height, cut);
  pen.fillStyle = '#0d0d0e';
  pen.fill();
  pen.save();
  pen.clip();
  // Clouds in the black stone.
  clouds(pen, width, height, (width * height) / 900, 60, ['rgba(104, 101, 98, 0.13)', 'rgba(0, 0, 0, 0.2)']);
  pen.fillStyle = blend(pen, [0, thick, 0, thick + 16], [0, 'rgba(0, 0, 0, 0.7)'], [1, 'rgba(0, 0, 0, 0)']);
  pen.fillRect(0, 0, width, thick + 16);
  pen.restore();
  // A small plate holds each corner.
  for (const [x, y] of [[9, 9], [width - 9, 9], [9, height - 9], [width - 9, height - 9]]) paintRivet(pen, x, y, 3.6);
}

function paintRivet(pen: Pen, x: number, y: number, size: number): void {
  for (const [grow, color, move] of [[1.4, '#050505', 0], [1, '#6b6a68', 0], [0.55, '#c9c6bd', -0.25]] as const) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x + size * move, y + size * move, size * grow, 0, 2 * Math.PI);
    pen.fill();
  }
}

function paintHeader(pen: Pen, { width, height }: Box): void {
  pen.fillStyle = blend(pen, [0, 0, 0, height], [0, '#4a413b'], [0.5, '#332c28'], [1, '#1f1a18']);
  pen.fillRect(0, 0, width, height);
  for (let n = 0; n < (width * height) / 60; n++) {
    pen.globalAlpha = 0.07;
    pen.fillStyle = n % 2 === 0 ? '#c0a88e' : '#000000';
    pen.fillRect(width * some(n), height * some(n + 77), 1 + 7 * some(n + 5), 1);
  }
  pen.globalAlpha = 1;
  fillBox(pen, { x: 0, y: height - 2, width, height: 2 }, '#070707');
  fillBox(pen, { x: 0, y: height, width, height: 1 }, '#55524e');
}

function paintIconFrame(pen: Pen, { width, height }: Box): void {
  const ring = (grow: number, line: number, color: string | CanvasGradient) => {
    pen.beginPath();
    pen.roundRect(grow, grow, width - 2 * grow, height - 2 * grow, 4);
    pen.lineWidth = line;
    pen.strokeStyle = color;
    pen.stroke();
  };
  // A little light over the upper half, like glass.
  pen.fillStyle = blend(pen, [0, 3, 0, height * 0.5], [0, 'rgba(255, 255, 255, 0.2)'], [1, 'rgba(255, 255, 255, 0)']);
  pen.fillRect(3, 3, width - 6, height * 0.5);
  ring(1, 4, '#060606');
  ring(2, 2.4, blend(pen, [0, 0, width, height], [0, '#c9c7c0'], [0.5, '#6f6e6c'], [1, '#3a3a3d']));
  ring(4, 1.4, 'rgba(0, 0, 0, 0.75)');
}
