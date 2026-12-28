import { COLORS, fillBox, text } from './draw';
import type { Pictures } from './pictures';
import { BUTTON, PANEL, buttonPieces, panelCorner, tiles } from './pieces';
import { isInside } from './screen';
import type { Box, Point } from './screen';

/** The painted kit. Without it, or while a picture is missing, everything is drawn as plain boxes. */
let pictures: Pictures = () => null;
/** Where a finger or the mouse is down, so that a button can answer at once. */
let touched: Point | null = null;
/** Every size is put together once, sharp enough for a phone. */
const ready = new Map<string, HTMLCanvasElement>();
const SHARP = 2.5;
const STONE_PARTS = ['corner', 'edge', 'ornament', 'fill'];
export const KIT_ART = [...['normal', 'pressed', 'disabled'].map((state) => `ui_button_${state}`), ...STONE_PARTS.map((part) => `ui_${part}_stone`)];
/** Room around a drawing for the ornaments, in game pixels. */
const ROOM = 8;
const DISABLED_ALPHA = 0.5;

export function useKit(painted: Pictures): void {
  pictures = painted;
  // Asked for now, so that the first tap already finds the pressed button.
  KIT_ART.forEach(pictures);
}

export function touch(point: Point | null): void {
  touched = point;
}

export function button(ctx: CanvasRenderingContext2D, box: Box, label: string, usable: boolean): void {
  const pressed = usable && touched !== null && isInside(touched, box);
  const state = !usable ? 'disabled' : pressed ? 'pressed' : 'normal';
  const painted = pictures(`ui_button_${state}`);
  if (painted) {
    ctx.save();
    if (!usable) ctx.globalAlpha = DISABLED_ALPHA;
    drawReady(ctx, `button ${state}`, box, (pen) => paintButton(pen, painted.image, box));
    ctx.restore();
  } else {
    plainBox(ctx, box, usable && !pressed ? COLORS.panel : COLORS.panelDim, usable ? COLORS.edge : COLORS.ground);
  }
  const y = box.y + box.height / 2 + (pressed ? 2 : 0);
  text(ctx, label, box.x + box.width / 2, y, 26, usable ? COLORS.bone : COLORS.dim);
}

/** A stone panel of any size. */
export function panel(ctx: CanvasRenderingContext2D, box: Box): void {
  const parts = STONE_PARTS.map((part) => pictures(`ui_${part}_stone`)?.image);
  if (parts.every((part) => part !== undefined)) {
    const [corner, edge, ornament, fill] = parts as CanvasImageSource[];
    drawReady(ctx, 'panel', box, (pen) => paintPanel(pen, { corner, edge, ornament, fill }, box));
  } else {
    plainBox(ctx, box, COLORS.panel, COLORS.edge);
  }
}

export function bar(ctx: CanvasRenderingContext2D, box: Box, value: number, max: number, color: string): void {
  const { x, y, width, height } = box;
  const full = (width * value) / max;
  fillBox(ctx, { x: x - 2, y: y - 2, width: width + 4, height: height + 4 }, COLORS.edge);
  fillBox(ctx, { x: x - 1, y: y - 1, width: width + 2, height: height + 2 }, COLORS.shadow);
  fillBox(ctx, box, COLORS.empty);
  fillBox(ctx, { ...box, width: full }, color);
  ctx.save();
  // Light from above, so that the colour looks round.
  ctx.globalAlpha = 0.2;
  fillBox(ctx, { x, y: y + 1, width: full, height: height * 0.3 }, COLORS.flash);
  ctx.globalAlpha = 0.3;
  fillBox(ctx, { x, y: y + height * 0.7, width: full, height: height * 0.3 }, COLORS.shadow);
  ctx.restore();
  text(ctx, `${value} / ${max}`, x + width / 2, y + height / 2 + 1, 15);
}

/** A square picture in a thin frame. Without a picture only the frame is seen. */
export function icon(ctx: CanvasRenderingContext2D, box: Box, name: string): void {
  plainBox(ctx, box, COLORS.panelDim, COLORS.edge);
  const picture = pictures(name);
  if (!picture) return;
  const scale = Math.min((box.width - 4) / picture.width, (box.height - 4) / picture.height);
  const [width, height] = [picture.width * scale, picture.height * scale];
  ctx.drawImage(picture.image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
}

function plainBox(ctx: CanvasRenderingContext2D, box: Box, color: string, edge: string): void {
  fillBox(ctx, box, color);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2);
}

type Pen = CanvasRenderingContext2D;

function drawReady(ctx: Pen, name: string, { x, y, width, height }: Box, paint: (pen: Pen) => void): void {
  const key = `${name} ${width} ${height}`;
  let done = ready.get(key);
  if (!done) {
    done = document.createElement('canvas');
    done.width = Math.ceil((width + 2 * ROOM) * SHARP);
    done.height = Math.ceil((height + 2 * ROOM) * SHARP);
    const pen = done.getContext('2d')!;
    pen.imageSmoothingQuality = 'high';
    pen.scale(SHARP, SHARP);
    pen.translate(ROOM, ROOM);
    paint(pen);
    ready.set(key, done);
  }
  ctx.drawImage(done, x - ROOM, y - ROOM, done.width / SHARP, done.height / SHARP);
}

function paintButton(pen: Pen, image: CanvasImageSource, { width, height }: Box): void {
  const scale = height / BUTTON.body;
  const tall = 213;
  for (const { from, wide, x, turned, softLeft, softRight } of buttonPieces(width, height)) {
    const soft = { left: softLeft ? BUTTON.soft : 0, right: softRight ? BUTTON.soft : 0 };
    const piece = softPiece(image, { x: from, y: 0, width: wide, height: tall }, soft);
    drawPiece(pen, piece, { x, y: -BUTTON.top * scale, width: wide * scale, height: tall * scale }, turned);
  }
}

type Stone = Record<'corner' | 'edge' | 'ornament' | 'fill', CanvasImageSource>;

function paintPanel(pen: Pen, stone: Stone, { width, height }: Box): void {
  const { scale, soft, over } = PANEL;
  pen.save();
  pen.beginPath();
  pen.rect(1, 1, width - 2, height - 2);
  pen.clip();
  // Each tile lies half a pixel over its neighbours, so that no line shines through.
  const size = PANEL.stone;
  for (const row of tiles(0, height, size)) {
    for (const column of tiles(0, width, size)) {
      drawPiece(pen, stone.fill, { x: column.at - 0.5, y: row.at - 0.5, width: size + 1, height: size + 1 }, column.turned, row.turned);
    }
  }
  // A little darker, so that words are easy to read.
  pen.globalAlpha = 0.35;
  fillBox(pen, { x: 0, y: 0, width, height }, COLORS.night);
  pen.restore();

  const edge = softPiece(stone.edge, { x: 0, y: 0, width: 84, height: 62 }, { bottom: 34 });
  const ornament = softPiece(stone.ornament, { x: 0, y: 0, width: 244, height: 75 }, { left: soft, right: soft, bottom: 30 });
  const shown = panelCorner(width, height) / scale;
  const cut = Math.min(PANEL.corner, shown + over.x);
  const corner = softPiece(stone.corner, { x: 0, y: 0, width: cut, height: cut }, { right: soft, bottom: soft });

  // The top edge is drawn four times, each time with the panel turned a quarter further.
  for (let side = 0; side < 4; side++) {
    const [long, deep] = side % 2 === 0 ? [width, height] : [height, width];
    pen.save();
    pen.translate(width / 2, height / 2);
    pen.rotate((side * Math.PI) / 2);
    pen.translate(-long / 2, -deep / 2);
    pen.save();
    pen.beginPath();
    pen.rect(4, -ROOM, long - 8, deep);
    pen.clip();
    for (const { at, turned } of tiles(0, long, 84 * scale)) {
      drawPiece(pen, edge, { x: at, y: -PANEL.edgeTop * scale, width: 84 * scale, height: 62 * scale }, turned);
    }
    pen.restore();
    if (long >= PANEL.ornamentFrom) {
      const wide = 244 * scale;
      drawPiece(pen, ornament, { x: (long - wide) / 2, y: -PANEL.ornamentTop * scale, width: wide, height: 75 * scale }, false);
    }
    pen.restore();
  }
  for (const [right, bottom] of [[false, false], [true, false], [false, true], [true, true]]) {
    const side = cut * scale;
    const x = right ? width - side + over.x * scale : -over.x * scale;
    const y = bottom ? height - side + over.y * scale : -over.y * scale;
    drawPiece(pen, corner, { x, y, width: side, height: side }, right, bottom);
  }
}

function drawPiece(pen: Pen, image: CanvasImageSource, box: Box, turnedX: boolean, turnedY = false): void {
  pen.save();
  pen.translate(box.x + (turnedX ? box.width : 0), box.y + (turnedY ? box.height : 0));
  pen.scale(turnedX ? -1 : 1, turnedY ? -1 : 1);
  pen.drawImage(image, 0, 0, box.width, box.height);
  pen.restore();
}

/** A part of a painting whose sides fade out over some dots. */
function softPiece(
  image: CanvasImageSource,
  { x, y, width, height }: Box,
  soft: Partial<Record<'left' | 'right' | 'bottom', number>>,
): HTMLCanvasElement {
  const piece = document.createElement('canvas');
  piece.width = Math.round(width);
  piece.height = Math.round(height);
  const pen = piece.getContext('2d')!;
  pen.drawImage(image, x, y, width, height, 0, 0, piece.width, piece.height);
  pen.globalCompositeOperation = 'destination-in';
  const fade = (fromX: number, fromY: number, toX: number, toY: number) => {
    const shade = pen.createLinearGradient(fromX, fromY, toX, toY);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 1)');
    pen.fillStyle = shade;
    pen.fillRect(0, 0, piece.width, piece.height);
  };
  if (soft.left) fade(0, 0, soft.left, 0);
  if (soft.right) fade(piece.width, 0, piece.width - soft.right, 0);
  if (soft.bottom) fade(0, piece.height, 0, piece.height - soft.bottom);
  return piece;
}
