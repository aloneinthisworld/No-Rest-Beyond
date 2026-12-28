// A test page for three depth tricks. It is not part of the game: take it out before release.
import { seededRandom } from './combat/random';
import type { HeroId } from './data/balance';
import { DEPTH } from './data/depth';
import type { LayerId } from './data/depth';
import { heroSize } from './data/sizes';
import { DEPTH_PAGE_TEXTS } from './data/texts';
import { breathAt } from './ui/breath';
import { dustAt, frameRate, shiftOf } from './ui/depth';
import { COLORS, fillBox, text } from './ui/draw';
import { button, useKit } from './ui/kit';
import { createPictures, loadPicture } from './ui/pictures';
import { GAME_HEIGHT, GAME_WIDTH, isInside, toGame } from './ui/screen';
import type { Box } from './ui/screen';
import { drawFloor, drawShadow } from './ui/shadow';
import { drawSprite } from './ui/sprite';
import { openStage } from './ui/stage';

type Trick = 'layers' | 'dust' | 'front';
const TRICKS: Trick[] = ['layers', 'dust', 'front'];
const on: Record<Trick, boolean> = { layers: true, dust: true, front: true };

const GROUND = 430;
const WIDE = GAME_WIDTH + 2 * DEPTH.margin;
/** The layers are painted once, sharp enough for a phone. */
const SHARP = 2;
const boxOf = (index: number): Box => ({ x: 20 + index * 236, y: 16, width: 220, height: 60 });

const pictures = createPictures(loadPicture, () => {});
useKit(pictures);
const { canvas, ctx, start } = openStage(draw);
const layers = {
  far: paint(paintFar),
  near: paint(paintNear),
  front: paint(paintFront),
};
const speck = paintSpeck();
let nextFrame = 0;
let moments: number[] = [];
let rate = 0;
let rateShownAt = 0;

function draw(): void {
  cancelAnimationFrame(nextFrame);
  const now = performance.now();
  moments = [...moments.slice(-60), now];
  if (now - rateShownAt > 500) {
    rate = frameRate(moments);
    rateShownAt = now;
  }

  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  if (on.layers) {
    drawLayer('far', now);
    drawLayer('near', now);
  }
  const shift = on.layers || on.front ? shiftOf('heroes', now) : 0;
  drawFloor(ctx, 0, GROUND, GAME_WIDTH);
  drawHero('viktor', 250 + shift, now);
  drawHero('rose', 455 + shift, now);
  const enemy = { x: 700 + shift, y: GROUND - 170, width: 160, height: 170 };
  drawShadow(ctx, { x: enemy.x + enemy.width / 2, y: GROUND }, enemy.width);
  fillBox(ctx, enemy, COLORS.enemy);
  if (on.dust) drawDust(now);
  if (on.front) drawLayer('front', now);

  TRICKS.forEach((trick, index) => button(ctx, boxOf(index), DEPTH_PAGE_TEXTS.trick(trick, on[trick]), on[trick]));
  text(ctx, DEPTH_PAGE_TEXTS.rate(rate), 850, 46, 22);
  nextFrame = requestAnimationFrame(draw);
}

function drawHero(hero: HeroId, x: number, now: number): void {
  const picture = pictures(`hero_${hero}_usual`);
  if (!picture) return;
  const size = heroSize(hero, picture);
  drawShadow(ctx, { x, y: GROUND }, size.width);
  drawSprite(ctx, picture.image, { x, y: GROUND }, size, breathAt(hero, now));
}

function drawLayer(id: Exclude<LayerId, 'heroes'>, now: number): void {
  ctx.drawImage(layers[id], shiftOf(id, now) - DEPTH.margin, 0, WIDE, GAME_HEIGHT);
}

function drawDust(now: number): void {
  ctx.save();
  for (let i = 0; i < DEPTH.dust; i++) {
    const { x, y, radius, alpha } = dustAt(i, now);
    ctx.globalAlpha = alpha;
    ctx.drawImage(speck, x - radius, y - radius, 2 * radius, 2 * radius);
  }
  ctx.restore();
}

function paint(painter: (pen: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = WIDE * SHARP;
  layer.height = GAME_HEIGHT * SHARP;
  const pen = layer.getContext('2d')!;
  pen.scale(SHARP, SHARP);
  painter(pen);
  return layer;
}

function fade(pen: CanvasRenderingContext2D, from: number, to: number, top: string, bottom: string): void {
  const colors = pen.createLinearGradient(0, from, 0, to);
  colors.addColorStop(0, top);
  colors.addColorStop(1, bottom);
  pen.fillStyle = colors;
  pen.fillRect(0, from, WIDE, to - from);
}

/** A dim sky and two rows of mountains in the mist. */
function paintFar(pen: CanvasRenderingContext2D): void {
  fade(pen, 0, GROUND, '#0d0b0e', '#3a3036');
  for (const { base, high, color, seed } of [
    { base: 260, high: 120, color: '#2b242b', seed: 3 },
    { base: 330, high: 80, color: '#221c23', seed: 11 },
  ]) {
    const random = seededRandom(seed);
    const waves = Array.from({ length: 7 }, (_, i) => ({ size: high / 1.7 ** i, long: 260 / 1.9 ** i, phase: random() * 9 }));
    pen.beginPath();
    pen.moveTo(0, GROUND);
    for (let x = 0; x <= WIDE; x += 3) {
      // The fold at zero gives sharp tops.
      const lift = waves.reduce((sum, w) => sum + w.size * (1 - 2 * Math.abs(Math.sin(x / w.long + w.phase))), 0);
      pen.lineTo(x, base - lift * 0.6);
    }
    pen.lineTo(WIDE, GROUND);
    pen.fillStyle = color;
    pen.fill();
  }
  fade(pen, GROUND - 130, GROUND, 'rgba(74, 62, 66, 0)', 'rgba(74, 62, 66, 0.55)');
}

/** Dead trees, close behind the fight. */
function paintNear(pen: CanvasRenderingContext2D): void {
  const random = seededRandom(20);
  pen.strokeStyle = '#100d11';
  pen.lineCap = 'round';
  const branch = (x: number, y: number, long: number, thick: number, turn: number): void => {
    if (long < 7) return;
    const toX = x + long * Math.sin(turn);
    const toY = y - long * Math.cos(turn);
    pen.lineWidth = thick;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + (random() - 0.5) * long * 0.4, (y + toY) / 2, toX, toY);
    pen.stroke();
    const arms = random() < 0.35 ? 3 : 2;
    for (let i = 0; i < arms; i++) {
      branch(toX, toY, long * (0.6 + 0.2 * random()), thick * 0.62, turn * 0.8 + (random() - 0.5) * 1.5);
    }
  };
  for (const [x, long] of [[70, 95], [265, 62], [610, 80], [790, 58], [1010, 100]]) {
    branch(x, GROUND + 4, long, long / 6, (random() - 0.5) * 0.3);
  }
}

/** Dark stones and grass at the bottom edge, in front of everyone. */
function paintFront(pen: CanvasRenderingContext2D): void {
  const random = seededRandom(5);
  pen.fillStyle = '#040304';
  for (const [middle, wide, high] of [[110, 330, 95], [1060, 380, 120]]) {
    pen.beginPath();
    pen.moveTo(middle - wide / 2, GAME_HEIGHT);
    for (let i = 1; i < 9; i++) {
      const up = Math.sin((Math.PI * i) / 9) ** 0.6 * high * (0.8 + 0.3 * random());
      pen.lineTo(middle - wide / 2 + (wide * i) / 9, GAME_HEIGHT - up);
    }
    pen.lineTo(middle + wide / 2, GAME_HEIGHT);
    pen.fill();
  }
  for (let i = 0; i < 260; i++) {
    const x = random() * WIDE;
    const high = 14 + 34 * random();
    const lean = (random() - 0.4) * 26;
    pen.beginPath();
    pen.moveTo(x - 2.5, GAME_HEIGHT);
    pen.quadraticCurveTo(x, GAME_HEIGHT - high * 0.6, x + lean, GAME_HEIGHT - high);
    pen.quadraticCurveTo(x + 3, GAME_HEIGHT - high * 0.5, x + 3, GAME_HEIGHT);
    pen.fill();
  }
}

/** A soft round speck without an edge. */
function paintSpeck(): HTMLCanvasElement {
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const pen = dot.getContext('2d')!;
  const light = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'rgba(226, 205, 168, 1)');
  light.addColorStop(0.35, 'rgba(226, 205, 168, 0.45)');
  light.addColorStop(1, 'rgba(226, 205, 168, 0)');
  pen.fillStyle = light;
  pen.fillRect(0, 0, 64, 64);
  return dot;
}

function toggle(trick: Trick | undefined): void {
  if (trick) on[trick] = !on[trick];
}
canvas.addEventListener('pointerdown', (event) => {
  const point = toGame({ x: event.clientX, y: event.clientY }, canvas.getBoundingClientRect());
  toggle(TRICKS.find((_, index) => isInside(point, boxOf(index))));
});
window.addEventListener('keydown', (event) => {
  if (!event.repeat) toggle(TRICKS[Number(/^(?:Digit|Numpad)([1-3])$/.exec(event.code)?.[1] ?? 0) - 1]);
});
start();
