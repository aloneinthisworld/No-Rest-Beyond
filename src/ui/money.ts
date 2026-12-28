import { MONEY_TEXTS } from '../data/texts';
import { COLORS, FONT, text } from './draw';

export type Coin = 'gold' | 'silver' | 'copper';
const COINS: Record<Coin, { color: string; light: string }> = {
  gold: { color: '#c9932e', light: '#f3d27a' },
  silver: { color: '#8f959c', light: '#dfe4e8' },
  copper: { color: '#9a5530', light: '#d89468' },
};

/** Money is one number of copper. Only the coins that are there are shown. */
export function coinsOf(copper: number): [Coin, number][] {
  const all: [Coin, number][] = [
    ['gold', Math.floor(copper / 10000)],
    ['silver', Math.floor(copper / 100) % 100],
    ['copper', copper % 100],
  ];
  const some = all.filter(([, amount]) => amount > 0);
  return some.length > 0 ? some : [['copper', 0]];
}

export function moneyWords(copper: number): string {
  return coinsOf(copper).map(([coin, amount]) => `${amount} ${MONEY_TEXTS[coin]}`).join(' ');
}

/** Small painted coins behind their numbers. It ends at right, and gives back where it begins. */
export function drawMoney(ctx: CanvasRenderingContext2D, copper: number, right: number, y: number, size: number, color = COLORS.bone): number {
  let x = right;
  for (const [coin, amount] of coinsOf(copper).reverse()) {
    const r = size * 0.42;
    drawCoin(ctx, coin, x - r, y - 1, r);
    x -= 2 * r + 5;
    text(ctx, String(amount), x, y, size, color, 'right');
    ctx.font = `${size}px ${FONT}`;
    x -= String(amount).length * size * 0.58 + size * 0.5;
  }
  return x;
}

function drawCoin(ctx: CanvasRenderingContext2D, coin: Coin, x: number, y: number, r: number): void {
  const { color, light } = COINS[coin];
  for (const [size, fill] of [[r, COLORS.shadow], [r * 0.9, light], [r * 0.78, color]] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, 2 * Math.PI);
    ctx.fill();
  }
  // A little light on the upper left.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.28, r * 0.28, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
