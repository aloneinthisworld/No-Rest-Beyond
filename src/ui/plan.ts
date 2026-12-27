import type { FightState } from '../combat/types';
import { FIGHT_TEXTS, HERO_NAMES } from '../data/texts';
import { COLORS, fillBox, text } from './draw';

/** What the sign above the enemy says. It only reads the plan, so it cannot be wrong. */
export function planWords({ enemy, ...state }: FightState): string {
  const { plan } = enemy;
  if (plan.type === 'nothing') return FIGHT_TEXTS.planNothing;
  const name = HERO_NAMES[state[plan.target].id];
  return plan.type === 'bigAttack' ? FIGHT_TEXTS.planBig(name) : FIGHT_TEXTS.planHit(name);
}

export function isPulsing(state: FightState): boolean {
  return state.result === 'fighting' && state.enemy.plan.type === 'bigAttack';
}

const WIDTH = 230;
const HEIGHT = 40;

/** Time is in milliseconds. Only the big attack moves. */
export function drawPlan(
  ctx: CanvasRenderingContext2D,
  state: FightState,
  x: number,
  y: number,
  time: number,
): void {
  const { type } = state.enemy.plan;
  const big = type === 'bigAttack';
  const wave = big ? (Math.sin(time / 160) + 1) / 2 : 0;
  const scale = 1 + 0.1 * wave;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const box = { x: -WIDTH / 2, y: -HEIGHT / 2, width: WIDTH, height: HEIGHT };
  fillBox(ctx, box, big ? COLORS.health : COLORS.panel);
  ctx.strokeStyle = big ? COLORS.open : COLORS.edge;
  ctx.lineWidth = big ? 2 + 2 * wave : 2;
  ctx.strokeRect(box.x, box.y, box.width, box.height);
  drawIcon(ctx, type, -WIDTH / 2 + 24);
  text(ctx, planWords(state), 18, 1, big ? 22 : 20);
  ctx.restore();
}

/** Three claw marks for a hit, a burst for the big attack, two bars for a lost turn. */
function drawIcon(ctx: CanvasRenderingContext2D, type: FightState['enemy']['plan']['type'], x: number): void {
  ctx.strokeStyle = COLORS.bone;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (type === 'hit') {
    for (const shift of [-7, 0, 7]) {
      ctx.moveTo(x + shift + 4, -10);
      ctx.lineTo(x + shift - 4, 10);
    }
  } else if (type === 'bigAttack') {
    for (let ray = 0; ray < 8; ray++) {
      const angle = (ray * Math.PI) / 4;
      ctx.moveTo(x + Math.cos(angle) * 4, Math.sin(angle) * 4);
      ctx.lineTo(x + Math.cos(angle) * 13, Math.sin(angle) * 13);
    }
  } else {
    for (const shift of [-5, 5]) {
      ctx.moveTo(x + shift, -9);
      ctx.lineTo(x + shift, 9);
    }
  }
  ctx.stroke();
}

/** A small arrow above the hero who will be hit. */
export function drawAim(ctx: CanvasRenderingContext2D, x: number, y: number, big: boolean): void {
  const size = big ? 13 : 9;
  ctx.fillStyle = COLORS.danger;
  ctx.beginPath();
  ctx.moveTo(x - size, y - size);
  ctx.lineTo(x + size, y - size);
  ctx.lineTo(x, y + size * 0.6);
  ctx.fill();
}
