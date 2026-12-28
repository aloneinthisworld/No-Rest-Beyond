import type { Actor, Side } from '../combat/types';
import { EFFECTS } from '../data/effects';
import type { SkillId } from '../data/skills';
import { between, wave } from './acts';
import { fillBox } from './draw';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import type { Box } from './screen';

type Pen = CanvasRenderingContext2D;
/** What the screen shows of a skill, in game pixels and milliseconds. */
export interface EffectView {
  time: number;
  by: Side;
  target: Side;
  places: Record<Actor, Box>;
}
type Paint = (pen: Pen, view: EffectView, wait: number, whole: number) => void;

const WARM = '#ffd27a';
const BRASS = '#c9963a';
const BLUE = '#8fd0ff';
const WIND = '#bfe8c0';

const middle = ({ x, y, width, height }: Box) => ({ x: x + width / 2, y: y + height / 2 });
/** The same number for the same n every time, from 0 to 1, so that nothing jumps between two drawings. */
const scatter = (n: number) => (Math.sin(n * 127.1) * 43758.5453) % 1;
const some = (n: number) => Math.abs(scatter(n));

function line(pen: Pen, points: [number, number][], width: number, color: string): void {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.beginPath();
  points.forEach(([x, y], n) => (n === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
  pen.stroke();
}
function dot(pen: Pen, x: number, y: number, size: number, color: string): void {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, Math.max(0, size), 0, 2 * Math.PI);
  pen.fill();
}

/** Behind everyone. */
const BEHIND: Partial<Record<SkillId, Paint>> = {
  // All colour leaves. The heroes are drawn afterwards, so they keep theirs.
  stop: (pen, { time }, _, whole) => {
    const share = Math.min(between(time, 0, 160), 1 - between(time, whole - 260, whole));
    pen.globalCompositeOperation = 'saturation';
    pen.globalAlpha = share;
    fillBox(pen, { x: -20, y: 0, width: GAME_WIDTH + 40, height: GAME_HEIGHT }, '#808080');
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 0.18 * share;
    fillBox(pen, { x: -20, y: 0, width: GAME_WIDTH + 40, height: 400 }, '#b9b9b9');
  },
};

/** In front of everyone. */
const FRONT: Partial<Record<SkillId, Paint>> = {
  // Two rows of teeth close and flash.
  bite: (pen, { time, places }, wait) => {
    const age = time - wait + 60;
    if (age < 0 || age > 330) return;
    const { x, y } = middle(places.enemy);
    const open = 46 * (1 - between(age, 0, 60));
    pen.globalAlpha = 1 - between(age, 170, 330);
    pen.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
      // Two long fangs, three short teeth between them and one behind each. The rows do not touch.
      for (let tooth = -3; tooth <= 3; tooth++) {
        const [wide, long] = Math.abs(tooth) === 2 ? [13, 46] : [9, 22];
        const root = y + side * (open + 56 - 3.2 * tooth * tooth);
        pen.beginPath();
        pen.moveTo(x + tooth * 25 - wide, root);
        pen.quadraticCurveTo(x + tooth * 25, root + side * 7, x + tooth * 25 + wide, root);
        pen.lineTo(x + tooth * 25, root - side * long);
        pen.fill();
      }
    }
  },
  // Drops fly to the side of each pull.
  shake: (pen, { time, places }, wait, whole) => {
    const { x, y } = middle(places.enemy);
    const pull = (whole - 260 - wait) / 6;
    for (let n = 0; n < 6; n++) {
      const age = time - wait - n * pull;
      if (age < 0 || age > 460) continue;
      const side = n % 2 === 0 ? 1 : -1;
      pen.globalAlpha = 1 - between(age, 300, 460);
      for (let drop = 0; drop < 5; drop++) {
        const far = (60 + 90 * some(n * 7 + drop)) * (age / 460);
        const high = -50 * (age / 460) * (1 + some(n + drop * 3)) + 170 * (age / 460) ** 2;
        dot(pen, x - 60 + side * far, y + high, 3 + 3 * some(drop + 1), '#b3222a');
      }
    }
  },
  // Round waves leave her mouth.
  bark: (pen, { time, by, places }) => {
    const body = places[by];
    const [x, y] = [body.x + body.width * 0.92, body.y + body.height * 0.3];
    for (let n = 0; n < 3; n++) {
      const age = between(time, 60 + n * 110, 620 + n * 110);
      if (age === 0 || age === 1) continue;
      pen.globalAlpha = 1 - age;
      pen.strokeStyle = WARM;
      pen.lineWidth = 9 * (1 - age) + 2;
      pen.beginPath();
      pen.arc(x, y, 20 + 330 * age, -0.55, 0.55);
      pen.stroke();
    }
  },
  // Three warm sparks fly in a bow to each friend.
  happyDance: (pen, { time, by, places }, wait, whole) => {
    const from = middle(places[by]);
    (['human', 'animal'] as const).forEach((side, friend) => {
      const to = places[side];
      for (let n = 0; n < 3; n++) {
        const lands = wait + n * 70;
        const fly = between(time, 120 + n * 70, lands);
        if (fly === 0) continue;
        const goal = { x: to.x + to.width * (0.25 + 0.25 * n), y: to.y + to.height * (0.35 + 0.12 * ((n + friend) % 3)) };
        const x = from.x + (goal.x - from.x) * fly;
        const y = from.y + (goal.y - from.y) * fly - 150 * wave(fly) * (1 - 0.3 * friend);
        const after = between(time, lands, whole);
        pen.globalAlpha = 0.35 * (1 - after);
        dot(pen, x, y, 14 + 34 * after, WARM);
        pen.globalAlpha = 1 - after;
        dot(pen, x, y, 7 * (1 - after), '#fff3cf');
      }
    });
  },
  // A white crack splits across the enemy.
  boneBreaker: (pen, { time, places }, wait) => {
    const age = time - wait;
    if (age < 0 || age > 420) return;
    const { x, y, width, height } = places.enemy;
    const grown = between(age, 0, 70);
    const points: [number, number][] = [];
    const steps = [0.62, 0.55, 0.6, 0.44, 0.5, 0.38, 0.43, 0.34];
    steps.forEach((step, n) => {
      if (n / 7 <= grown) points.push([x + width * step, y - 14 + (height + 14) * (n / 7) ** 0.9]);
    });
    pen.globalAlpha = 1 - between(age, 220, 420);
    line(pen, points, 11, 'rgba(255, 255, 255, 0.35)');
    line(pen, points, 5, '#ffffff');
    points.forEach(([px, py], n) => {
      // Three small cracks leave the big one.
      if (n === 0 || n % 2 === 0) return;
      const side = n % 4 === 1 ? -1 : 1;
      line(pen, [[px, py], [px + side * 26, py + 12], [px + side * (40 + 9 * n), py + 34]], 3, '#ffffff');
    });
  },
  // A thin line first. Half a second later the cut arrives.
  timeCut: (pen, { time, places }, wait) => {
    const { x, y } = middle(places.enemy);
    const from: [number, number] = [x - 135, y + 85];
    const far = between(time, 40, 190);
    const to: [number, number] = [x - 135 + 270 * far, y + 85 - 170 * far];
    const age = time - wait;
    if (age < 0) {
      if (far > 0) line(pen, [from, to], 2, BLUE);
      return;
    }
    const gone = between(age, 60, 360);
    if (gone === 1) return;
    pen.globalAlpha = 1 - gone;
    line(pen, [from, to], 24 * (1 - gone), 'rgba(143, 208, 255, 0.45)');
    line(pen, [from, to], 9 * (1 - gone), '#ffffff');
  },
  // Small brass pieces fly out of the pocket and click into a round shield.
  tinker: (pen, { time, by, target, places }, wait, whole) => {
    const pocket = middle(places[by]);
    const friend = middle(places[target]);
    const size = places[target].height * 0.58;
    const gone = between(time, whole - 220, whole);
    pen.globalAlpha = 1 - gone;
    for (let n = 0; n < 10; n++) {
      const lands = wait - 200 + n * 22;
      const fly = between(time, n * 22, lands);
      if (fly === 0) continue;
      const angle = (2 * Math.PI * n) / 10 - Math.PI / 2;
      const goal = { x: friend.x + size * Math.cos(angle), y: friend.y + size * Math.sin(angle) };
      pen.save();
      pen.translate(pocket.x + (goal.x - pocket.x) * fly, pocket.y + (goal.y - pocket.y) * fly - 60 * wave(fly));
      pen.rotate(angle + Math.PI / 2 + 7 * (1 - fly));
      const wide = 14 + (size * 0.6 - 14) * between(time, lands, lands + 60);
      fillBox(pen, { x: -wide / 2, y: -6, width: wide, height: 12 }, BRASS);
      fillBox(pen, { x: -wide / 2, y: -6, width: wide, height: 3 }, '#f0cf83');
      pen.restore();
    }
    const click = between(time, wait, wait + 220);
    if (click > 0 && click < 1) {
      pen.globalAlpha = 1 - click;
      pen.strokeStyle = '#fff0c4';
      pen.lineWidth = 6;
      pen.beginPath();
      pen.arc(friend.x, friend.y, size + 16 * click, 0, 2 * Math.PI);
      pen.stroke();
    }
  },
  // A gold ring with the marks of a clock passes over the animal, from the head to the feet.
  borrowedSecond: (pen, { time, places }, _, whole) => {
    const { x, y, width, height } = places.animal;
    const t = between(time, 80, whole - 150);
    if (t === 0 || t === 1) return;
    pen.globalAlpha = Math.min(1, 4 * wave(t));
    pen.save();
    pen.translate(x + width / 2, y - 26 + (height + 26) * t);
    pen.scale(1, 0.26);
    pen.strokeStyle = WARM;
    pen.lineWidth = 6;
    pen.beginPath();
    pen.arc(0, 0, width * 0.68, 0, 2 * Math.PI);
    pen.stroke();
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour * Math.PI) / 6 + 5 * t;
      const [inner, outer] = [width * 0.68 + 8, width * 0.68 + (hour % 3 === 0 ? 34 : 20)];
      line(pen, [[inner * Math.cos(angle), inner * Math.sin(angle)], [outer * Math.cos(angle), outer * Math.sin(angle)]], 6, WARM);
    }
    pen.restore();
  },
  // Dust that does not fall.
  stop: (pen, { time }, _, whole) => {
    pen.globalAlpha = 0.75 * Math.min(between(time, 100, 260), 1 - between(time, whole - 260, whole));
    for (let n = 1; n <= 46; n++) dot(pen, GAME_WIDTH * some(n), 60 + 320 * some(n + 60), 1 + 2 * some(n + 9), '#e6e6e6');
  },
  // Left, then right, very fast.
  scratch: (pen, { time, places }, wait) => {
    const { x, y } = middle(places.enemy);
    [-1, 1].forEach((side, n) => {
      const age = time - wait - n * 120 + 40;
      if (age < 0 || age > 300) return;
      const far = between(age, 0, 60);
      pen.globalAlpha = 1 - between(age, 110, 300);
      const from: [number, number] = [x + side * 78, y - 82];
      line(pen, [from, [from[0] - side * 156 * far, from[1] + 164 * far]], 8, '#ffffff');
    });
  },
  // Pale green lines sweep the whole screen, and leaves of grass follow.
  gust: (pen, { time }, _, whole) => {
    for (let n = 1; n <= 13; n++) {
      const t = between(time, 170 * some(n), 520 + 200 * some(n + 5));
      if (t === 0 || t === 1) continue;
      const head = -240 + (GAME_WIDTH + 520) * t;
      const y = 90 + 285 * some(n + 21);
      const points: [number, number][] = [];
      for (let part = 0; part <= 12; part++) points.push([head - 240 + part * 20, y + 9 * Math.sin((head + part * 20) / 70 + n)]);
      pen.globalAlpha = 0.75 * wave(t);
      line(pen, points, 2 + 3 * some(n + 2), WIND);
    }
    for (let n = 1; n <= 22; n++) {
      const t = between(time, 330 * some(n + 40), whole - 330 * some(n + 70));
      if (t === 0 || t === 1) continue;
      pen.save();
      pen.globalAlpha = wave(t);
      pen.translate(-60 + (GAME_WIDTH + 160) * t, 380 - 210 * some(n + 11) * wave(t) - 10);
      pen.rotate(12 * t + n);
      fillBox(pen, { x: -7, y: -1.5, width: 14, height: 3 }, '#7f9f6a');
      pen.restore();
    }
  },
};

export function drawEffect(ctx: Pen, layer: 'behind' | 'front', skill: SkillId, view: EffectView): void {
  const effect = EFFECTS[skill];
  const paint = (layer === 'behind' ? BEHIND : FRONT)[skill];
  if (!effect || !paint || view.time >= effect.time) return;
  ctx.save();
  paint(ctx, view, effect.wait, effect.time);
  ctx.restore();
}
