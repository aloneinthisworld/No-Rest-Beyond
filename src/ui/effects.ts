import type { Actor, Side } from '../combat/types';
import { EFFECTS } from '../data/effects';
import type { SkillId } from '../data/skills';
import { between, wave } from './acts';
import { fillBox } from './draw';
import type { NumberKind } from './numbers';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import type { Box } from './screen';
import { shine } from './stamp';

type Pen = CanvasRenderingContext2D;
/** What the screen shows of a skill, in game pixels and milliseconds. */
export interface EffectView {
  time: number;
  by: Side;
  target: Side;
  places: Record<Actor, Box>;
}
type Paint = (pen: Pen, view: EffectView, wait: number, whole: number) => void;

const WARM = '#ffc23d';
const FIRE = '#ff6a1a';
const BLOOD = '#e0161c';
const BRASS = '#d8962e';
const BLUE = '#3fa8ff';
const WIND = '#4fe38a';
const SHADOW = '#8a3cff';

const middle = ({ x, y, width, height }: Box) => ({ x: x + width / 2, y: y + height / 2 });
/** The same number for the same n every time, from 0 to 1, so that nothing jumps between two drawings. */
const some = (n: number) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1);
/** Fast at first, then slow. */
const burst = (t: number) => 1 - (1 - t) ** 3;

function line(pen: Pen, points: [number, number][], width: number, color: string): void {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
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
/** Light adds itself to what is behind it. */
function lit(pen: Pen, paint: () => void): void {
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  paint();
  pen.restore();
}

/** A blade of light: thin at both ends, thick in the middle, bent to one side. Far is how much of it is there. */
function slash(pen: Pen, from: [number, number], to: [number, number], width: number, bend: number, color: string, far = 1): void {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / long, dx / long];
  const at = (t: number, side: number): [number, number] => {
    const out = 4 * t * (1 - t) * bend + side * Math.sin(Math.PI * t) ** 0.8 * width;
    return [from[0] + dx * t + nx * out, from[1] + dy * t + ny * out];
  };
  const blade = (share: number, fill: string) => {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(...at(0, 0));
    for (let n = 1; n <= 14; n++) pen.lineTo(...at((n / 14) * far, share));
    for (let n = 14; n >= 0; n--) pen.lineTo(...at((n / 14) * far, -share * 0.35));
    pen.fill();
  };
  const alpha = pen.globalAlpha;
  const [x, y] = at(far / 2, 0);
  lit(pen, () => {
    pen.globalAlpha = alpha * 0.55;
    shine(pen, x, y, long * 0.55, color);
  });
  pen.globalAlpha = alpha * 0.55;
  blade(1.7, color);
  pen.globalAlpha = alpha;
  blade(1, color);
  blade(0.5, '#ffffff');
}

/** A star of light with long and short points. */
function star(pen: Pen, x: number, y: number, size: number, points: number, turn: number, color: string): void {
  pen.fillStyle = color;
  pen.beginPath();
  for (let n = 0; n < points * 2; n++) {
    const far = n % 2 === 0 ? size * (0.55 + 0.45 * some(n + points)) : size * 0.2;
    const angle = turn + (Math.PI * n) / points;
    const place: [number, number] = [x + far * Math.cos(angle), y + far * Math.sin(angle)];
    if (n === 0) pen.moveTo(...place);
    else pen.lineTo(...place);
  }
  pen.fill();
}

/** Sparks that fly away from a point and fall. */
function sparks(pen: Pen, x: number, y: number, t: number, count: number, far: number, color: string, seed = 0): void {
  for (let n = 0; n < count; n++) {
    const angle = 2 * Math.PI * some(n + seed + 3);
    const reach = far * (0.45 + 0.55 * some(n + seed + 31));
    const place = (at: number): [number, number] => [x + reach * burst(at) * Math.cos(angle), y + reach * burst(at) * Math.sin(angle) + 70 * at * at];
    line(pen, [place(Math.max(0, t - 0.12)), place(t)], (5 - 4 * t) * (0.5 + some(n + seed)), n % 3 === 0 ? '#fff6d8' : color);
  }
}

/** A cloud of round smoke. */
function smoke(pen: Pen, x: number, y: number, t: number, size: number, color: string): void {
  const alpha = pen.globalAlpha;
  for (let n = 0; n < 11; n++) {
    const angle = (2 * Math.PI * n) / 11 + some(n);
    const far = size * (0.25 + 0.75 * burst(t)) * (0.5 + 0.5 * some(n + 8));
    pen.globalAlpha = alpha * (1 - t) * 0.8;
    shine(pen, x + far * Math.cos(angle), y + 0.55 * far * Math.sin(angle) - 40 * t, size * (0.5 + 0.35 * some(n + 2)), n % 2 === 0 ? color : '#1a0830');
  }
  pen.globalAlpha = alpha;
}

/** A clock of light: a ring, twelve marks and two hands. */
function clock(pen: Pen, size: number, turn: number, color: string): void {
  const ring = (radius: number, width: number, shade: string) => {
    pen.strokeStyle = shade;
    pen.lineWidth = width;
    pen.beginPath();
    pen.arc(0, 0, radius, 0, 2 * Math.PI);
    pen.stroke();
  };
  ring(size, 12, `${color}66`);
  ring(size, 5, color);
  ring(size, 2, '#ffffff');
  ring(size * 0.72, 2, color);
  for (let hour = 0; hour < 12; hour++) {
    const angle = (hour * Math.PI) / 6 + turn * 0.25;
    const inner = size * (hour % 3 === 0 ? 0.74 : 0.84);
    line(pen, [[inner * Math.cos(angle), inner * Math.sin(angle)], [size * 0.95 * Math.cos(angle), size * 0.95 * Math.sin(angle)]], hour % 3 === 0 ? 6 : 3, color);
  }
  for (const [far, speed] of [[0.66, 3], [0.44, 1]]) {
    const angle = turn * speed - Math.PI / 2;
    line(pen, [[0, 0], [size * far * Math.cos(angle), size * far * Math.sin(angle)]], 7, color);
    line(pen, [[0, 0], [size * far * Math.cos(angle), size * far * Math.sin(angle)]], 2.5, '#ffffff');
  }
}

/** Behind everyone. */
const BEHIND: Partial<Record<SkillId, Paint>> = {
  // All colour leaves, and a great clock of ice stands still. The heroes are drawn afterwards, so they keep their colour.
  stop: (pen, { time }, _, whole) => {
    const share = Math.min(between(time, 0, 160), 1 - between(time, whole - 260, whole));
    pen.globalCompositeOperation = 'saturation';
    pen.globalAlpha = share;
    fillBox(pen, { x: -20, y: -20, width: GAME_WIDTH + 40, height: GAME_HEIGHT + 40 }, '#808080');
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 0.34 * share;
    fillBox(pen, { x: -20, y: -20, width: GAME_WIDTH + 40, height: GAME_HEIGHT + 40 }, '#5fb4ff');
    pen.globalAlpha = 0.85 * share;
    pen.translate(GAME_WIDTH / 2, 236);
    shine(pen, 0, 0, 260, BLUE);
    clock(pen, 130 + 20 * share, 0.6 * between(time, 0, 260), '#9fd8ff');
  },
  // Light rises from the ground under the one who shouts.
  bark: (pen, { time, by, places }, _, whole) => groundLight(pen, places[by], between(time, 0, whole), FIRE),
  happyDance: (pen, { time, by, places }, _, whole) => groundLight(pen, places[by], between(time, 0, whole), WARM),
  borrowedSecond: (pen, { time, places }, _, whole) => groundLight(pen, places.animal, between(time, 0, whole), WARM),
  slow: (pen, { time, places }, _, whole) => groundLight(pen, places.enemy, between(time, 0, whole), BLUE),
};

function groundLight(pen: Pen, body: Box, t: number, color: string): void {
  lit(pen, () => {
    pen.globalAlpha = wave(t) * 0.9;
    pen.translate(body.x + body.width / 2, body.y + body.height);
    pen.save();
    pen.scale(1, 0.24);
    shine(pen, 0, 0, body.width * 0.95, color);
    pen.restore();
    // Beams that stand on the light.
    for (let n = 0; n < 7; n++) {
      const x = (some(n + 4) - 0.5) * body.width;
      const high = body.height * (0.4 + 0.6 * some(n + 14)) * wave(t);
      pen.globalAlpha = 0.16 * wave(t);
      fillBox(pen, { x: x - 7, y: -high, width: 14, height: high }, color);
      fillBox(pen, { x: x - 2, y: -high * 1.1, width: 4, height: high * 1.1 }, '#ffffff');
    }
  });
}

/** In front of everyone. */
const FRONT: Partial<Record<SkillId, Paint>> = {
  // Two rows of great teeth close, and the air turns red.
  bite: (pen, { time, places }, wait) => {
    const age = time - wait + 60;
    if (age < 0 || age > 330) return;
    const { x, y } = middle(places.enemy);
    const open = 52 * (1 - between(age, 0, 60));
    pen.globalAlpha = 1 - between(age, 170, 330);
    lit(pen, () => shine(pen, x, y, 150, BLOOD));
    for (const side of [-1, 1]) {
      // Two long fangs, three short teeth between them and one behind each. The rows do not touch.
      for (let tooth = -3; tooth <= 3; tooth++) {
        const isFang = Math.abs(tooth) === 2;
        const [wide, long] = isFang ? [16, 62] : [11, 28];
        const root = y + side * (open + 62 - 3.2 * tooth * tooth);
        const shape = (grow: number, color: string) => {
          pen.fillStyle = color;
          pen.beginPath();
          pen.moveTo(x + tooth * 27 - wide - grow, root + side * grow);
          pen.quadraticCurveTo(x + tooth * 27, root + side * (9 + grow), x + tooth * 27 + wide + grow, root + side * grow);
          pen.quadraticCurveTo(x + tooth * 27 + wide * 0.7, root - side * long * 0.6, x + tooth * 27, root - side * (long + grow));
          pen.quadraticCurveTo(x + tooth * 27 - wide * 0.3, root - side * long * 0.5, x + tooth * 27 - wide - grow, root + side * grow);
          pen.fill();
        };
        shape(4, '#3a0606');
        shape(0, '#fff4dc');
        line(pen, [[x + tooth * 27 + wide * 0.35, root - side * 2], [x + tooth * 27 + 2, root - side * long * 0.7]], 3, '#d8b98a');
      }
    }
  },
  // A red claw of cloth and drops to the side of each pull.
  shake: (pen, { time, places }, wait, whole) => {
    const { x, y } = middle(places.enemy);
    const pull = (whole - 260 - wait) / 6;
    for (let n = 0; n < 6; n++) {
      const age = time - wait - n * pull;
      if (age < 0 || age > 460) continue;
      const side = n % 2 === 0 ? 1 : -1;
      pen.globalAlpha = 1 - between(age, 90, 300);
      if (age < 300) slash(pen, [x - side * 74, y - 36 + 10 * n], [x + side * 104, y + 18 - 6 * n], 15, side * 30, BLOOD, between(age, 0, 90));
      pen.globalAlpha = 1 - between(age, 300, 460);
      for (let drop = 0; drop < 8; drop++) {
        const far = (60 + 110 * some(n * 7 + drop)) * (age / 460);
        const high = -60 * (age / 460) * (1 + some(n + drop * 3)) + 190 * (age / 460) ** 2;
        const size = 3 + 4 * some(drop + 1);
        dot(pen, x - 50 + side * far, y + high, size + 1.5, '#4a0306');
        dot(pen, x - 50 + side * far, y + high, size, '#ff2a2a');
      }
    }
  },
  // Thick golden waves leave her mouth.
  bark: (pen, { time, by, places }) => {
    const body = places[by];
    const [x, y] = [body.x + body.width * 0.92, body.y + body.height * 0.3];
    lit(pen, () => {
      pen.globalAlpha = 1 - between(time, 120, 520);
      shine(pen, x + 12, y, 70, WARM);
    });
    for (let n = 0; n < 4; n++) {
      const age = between(time, 40 + n * 95, 560 + n * 95);
      if (age === 0 || age === 1) continue;
      const radius = 20 + 340 * burst(age);
      for (const [width, color, alpha] of [[30, FIRE, 0.35], [14, WARM, 0.85], [5, '#fff8dc', 1]] as const) {
        pen.globalAlpha = (1 - age) * alpha;
        pen.strokeStyle = color;
        pen.lineCap = 'round';
        pen.lineWidth = width * (1 - 0.6 * age);
        pen.beginPath();
        pen.arc(x, y, radius, -0.5, 0.5);
        pen.stroke();
      }
    }
  },
  // Three golden comets fly in a bow to each friend.
  happyDance: (pen, { time, by, places }, wait, whole) => {
    const from = middle(places[by]);
    (['human', 'animal'] as const).forEach((side, friend) => {
      const to = places[side];
      for (let n = 0; n < 3; n++) {
        const lands = wait + n * 70;
        const goal = { x: to.x + to.width * (0.25 + 0.25 * n), y: to.y + to.height * (0.35 + 0.12 * ((n + friend) % 3)) };
        const placeAt = (fly: number): [number, number] => [
          from.x + (goal.x - from.x) * fly,
          from.y + (goal.y - from.y) * fly - 150 * wave(fly) * (1 - 0.3 * friend),
        ];
        const fly = between(time, 120 + n * 70, lands);
        if (fly === 0) continue;
        const after = between(time, lands, whole);
        lit(pen, () => {
          // The tail of the comet.
          for (let tail = 6; tail > 0 && fly < 1; tail--) {
            const [x, y] = placeAt(Math.max(0, fly - tail * 0.045));
            pen.globalAlpha = 0.5 * (1 - tail / 7);
            shine(pen, x, y, 20 - tail * 2, WARM);
          }
          const [x, y] = placeAt(fly);
          pen.globalAlpha = 1 - after;
          shine(pen, x, y, 30 + 46 * after, WARM);
        });
        const [x, y] = placeAt(fly);
        pen.globalAlpha = 1 - after;
        star(pen, x, y, 15 * (1 - 0.4 * after), 4, time / 130, '#fff6d0');
      }
    });
  },
  // A burning crack splits across the enemy, and pieces fly.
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
    lit(pen, () => shine(pen, x + width / 2, y + height / 2, 190, FIRE));
    const cracks = (thick: number, color: string) => {
      line(pen, points, thick, color);
      points.forEach(([px, py], n) => {
        // Three small cracks leave the big one.
        if (n === 0 || n % 2 === 0) return;
        const side = n % 4 === 1 ? -1 : 1;
        line(pen, [[px, py], [px + side * 30, py + 12], [px + side * (48 + 9 * n), py + 38]], thick * 0.55, color);
      });
    };
    cracks(22, 'rgba(255, 90, 20, 0.55)');
    cracks(12, WARM);
    cracks(5, '#ffffff');
    // Broken pieces of stone.
    for (let n = 0; n < 12; n++) {
      const t = age / 420;
      const angle = -Math.PI * some(n + 6);
      const far = (70 + 130 * some(n + 16)) * burst(t);
      pen.save();
      pen.translate(x + width / 2 + far * Math.cos(angle), y + height * 0.75 + far * Math.sin(angle) + 150 * t * t);
      pen.rotate(8 * t + n);
      const size = 5 + 8 * some(n);
      fillBox(pen, { x: -size / 2 - 1.5, y: -size / 2 - 1.5, width: size + 3, height: size * 0.7 + 3 }, '#1c0f08');
      fillBox(pen, { x: -size / 2, y: -size / 2, width: size, height: size * 0.7 }, n % 2 === 0 ? '#f3e6c8' : '#b59a72');
      pen.restore();
    }
  },
  // A thin line first. Half a second later the cut arrives.
  timeCut: (pen, { time, places }, wait) => {
    const { x, y } = middle(places.enemy);
    const from: [number, number] = [x - 145, y + 92];
    const to: [number, number] = [x + 145, y - 92];
    const far = between(time, 40, 190);
    const age = time - wait;
    if (age < 0) {
      if (far === 0) return;
      const tip: [number, number] = [from[0] + (to[0] - from[0]) * far, from[1] + (to[1] - from[1]) * far];
      line(pen, [from, tip], 6, 'rgba(63, 168, 255, 0.4)');
      line(pen, [from, tip], 2, '#d8f0ff');
      lit(pen, () => shine(pen, tip[0], tip[1], 26, BLUE));
      return;
    }
    const gone = between(age, 60, 380);
    if (gone === 1) return;
    pen.globalAlpha = 1 - gone;
    slash(pen, from, to, 26 * (1 - 0.5 * gone), 26, BLUE);
    pen.translate(x, y);
    pen.globalAlpha = (1 - gone) * 0.7;
    clock(pen, 60 + 60 * burst(gone), 2 * gone, '#7cc8ff');
  },
  // A blue clock lies around the enemy, and its hands nearly stand still.
  slow: (pen, { time, places }, _, whole) => {
    const { x, y, width, height } = places.enemy;
    const t = between(time, 0, whole);
    pen.globalAlpha = Math.min(1, 2.4 * wave(t)) * 0.9;
    pen.translate(x + width / 2, y + height * 0.5);
    lit(pen, () => shine(pen, 0, 0, 150, BLUE));
    clock(pen, 84, 1.6 * Math.sqrt(t), '#6fc0ff');
  },
  // Small brass pieces fly out of the pocket and click into a round shield.
  tinker: (pen, { time, by, target, places }, wait, whole) => {
    const pocket = middle(places[by]);
    const friend = middle(places[target]);
    const size = places[target].height * 0.58;
    const gone = between(time, whole - 220, whole);
    const done = between(time, wait - 120, wait + 60);
    lit(pen, () => {
      pen.globalAlpha = 0.5 * done * (1 - gone);
      shine(pen, friend.x, friend.y, size * 1.25, WARM);
    });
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
      const wide = 16 + (size * 0.62 - 16) * between(time, lands, lands + 60);
      fillBox(pen, { x: -wide / 2 - 2, y: -11, width: wide + 4, height: 22 }, '#2a1604');
      fillBox(pen, { x: -wide / 2, y: -9, width: wide, height: 18 }, BRASS);
      fillBox(pen, { x: -wide / 2, y: -9, width: wide, height: 5 }, '#ffe09a');
      fillBox(pen, { x: -wide / 2, y: 4, width: wide, height: 5 }, '#8a520f');
      dot(pen, 0, 0, 3.5, '#4a2a08');
      pen.restore();
    }
    const click = between(time, wait, wait + 260);
    if (click > 0 && click < 1) {
      pen.globalAlpha = 1 - click;
      pen.strokeStyle = '#fff3cc';
      pen.lineWidth = 12 * (1 - click) + 2;
      pen.beginPath();
      pen.arc(friend.x, friend.y, size + 34 * burst(click), 0, 2 * Math.PI);
      pen.stroke();
      sparks(pen, friend.x, friend.y, click, 18, size * 1.5, WARM, 40);
    }
  },
  // A gold ring with the marks of a clock passes over the animal, from the head to the feet.
  borrowedSecond: (pen, { time, places }, _, whole) => {
    const { x, y, width, height } = places.animal;
    const t = between(time, 80, whole - 150);
    if (t === 0 || t === 1) return;
    pen.globalAlpha = Math.min(1, 4 * wave(t));
    pen.translate(x + width / 2, y - 26 + (height + 26) * t);
    pen.scale(1, 0.26);
    lit(pen, () => shine(pen, 0, 0, width * 0.9, WARM));
    clock(pen, width * 0.72, 5 * t, WARM);
  },
  // Dust and splinters of ice that do not fall.
  stop: (pen, { time }, _, whole) => {
    pen.globalAlpha = 0.9 * Math.min(between(time, 100, 260), 1 - between(time, whole - 260, whole));
    for (let n = 1; n <= 46; n++) {
      const [x, y, size] = [GAME_WIDTH * some(n), 60 + 340 * some(n + 60), 2 + 7 * some(n + 9)];
      if (n % 3 === 0) star(pen, x, y, size * 1.5, 4, 0, '#dff3ff');
      else dot(pen, x, y, size * 0.35, '#ffffff');
    }
  },
  // Three claws, left and then right, very fast.
  scratch: (pen, { time, places }, wait) => {
    const { x, y } = middle(places.enemy);
    [-1, 1].forEach((side, n) => {
      const age = time - wait - n * 120 + 40;
      if (age < 0 || age > 300) return;
      pen.globalAlpha = 1 - between(age, 120, 300);
      for (const claw of [-1, 0, 1]) {
        const start: [number, number] = [x + side * (82 - 12 * Math.abs(claw)) + claw * 34, y - 88 + 12 * Math.abs(claw)];
        slash(pen, start, [start[0] - side * 150, start[1] + 166], 11, side * 20, '#9fc4ff', between(age, 0, 70 + 15 * (claw + 1)));
      }
    });
  },
  // Violet smoke where he goes into the shadow, and where he comes out of it.
  shadowStep: (pen, { time, by, places }) => {
    const home = places[by];
    const [near, far] = [home.x + home.width / 2, places.enemy.x + places.enemy.width * 0.9];
    const ground = home.y + home.height - 12;
    for (const [x, start] of [[near, 90], [far, 320], [far, 840], [near, 930]]) {
      const t = between(time, start, start + 380);
      if (t === 0 || t === 1) continue;
      pen.globalAlpha = 1;
      smoke(pen, x, ground, t, 105, SHADOW);
      pen.globalAlpha = 1 - t;
      sparks(pen, x, ground - 20, t, 9, 110, '#c79bff', start);
    }
    // Two amber eyes in the dark.
    const look = wave(between(time, 380, 820));
    if (look === 0) return;
    pen.globalAlpha = look;
    for (const side of [-1, 1]) {
      const [x, y] = [far + side * 15, ground - 74];
      lit(pen, () => shine(pen, x, y, 26, WARM));
      star(pen, x, y, 10, 2, 0, '#ffe27a');
    }
  },
  // Broad green ribbons of wind sweep the whole screen, and leaves follow.
  gust: (pen, { time }, _, whole) => {
    for (let n = 1; n <= 13; n++) {
      const t = between(time, 170 * some(n), 520 + 200 * some(n + 5));
      if (t === 0 || t === 1) continue;
      const head = -240 + (GAME_WIDTH + 620) * t;
      const y = 90 + 285 * some(n + 21);
      const points: [number, number][] = [];
      for (let part = 0; part <= 15; part++) points.push([head - 300 + part * 20, y + 15 * Math.sin((head + part * 20) / 60 + n)]);
      const thick = 4 + 8 * some(n + 2);
      pen.globalAlpha = 0.35 * wave(t);
      line(pen, points, thick * 2.4, '#1fa85a');
      pen.globalAlpha = 0.85 * wave(t);
      line(pen, points.slice(3), thick, WIND);
      line(pen, points.slice(6), thick * 0.4, '#f0fff2');
    }
    for (let n = 1; n <= 24; n++) {
      const t = between(time, 330 * some(n + 40), whole - 330 * some(n + 70));
      if (t === 0 || t === 1) continue;
      pen.save();
      pen.globalAlpha = Math.min(1, 2 * wave(t));
      pen.translate(-60 + (GAME_WIDTH + 160) * t, 380 - 250 * some(n + 11) * wave(t) - 10);
      pen.rotate(12 * t + n);
      const size = 7 + 7 * some(n + 3);
      for (const [grow, color] of [[2, '#0d3a12'], [0, n % 2 === 0 ? '#5fd03a' : '#2f9e33']] as const) {
        pen.fillStyle = color;
        pen.beginPath();
        pen.ellipse(0, 0, size + grow, size * 0.42 + grow, 0, 0, 2 * Math.PI);
        pen.fill();
      }
      pen.restore();
    }
  },
};

interface Hit {
  start: number;
  kind: NumberKind;
  on: Actor;
  heavy: boolean;
}
/** The colours and the size of each kind of hit. */
const IMPACTS: Record<NumberKind, { color: string; size: number }> = {
  normal: { color: '#ff8a1e', size: 78 },
  critical: { color: '#ffd21e', size: 112 },
  break: { color: '#ffb01e', size: 165 },
  heal: { color: '#57ff5a', size: 90 },
  bleed: { color: '#ff1f1f', size: 54 },
  poison: { color: '#b14bff', size: 60 },
};
const IMPACT_TIME = 380;
const HEAL_TIME = 900;

/** What every hit and every healing looks like, whoever did it. */
export function drawImpact(ctx: Pen, { start, kind, on, heavy }: Hit, now: number, body: Box): void {
  const age = now - start;
  const whole = kind === 'heal' ? HEAL_TIME : IMPACT_TIME;
  if (age < 0 || age >= whole) return;
  const t = age / whole;
  const { color, size } = IMPACTS[kind];
  const { x, y } = middle(body);
  ctx.save();
  if (kind === 'heal') drawHealing(ctx, body, t, color);
  else if (kind === 'bleed' || kind === 'poison') {
    ctx.globalAlpha = 1 - t;
    lit(ctx, () => shine(ctx, x, y, size * 1.4, color));
    sparks(ctx, x, y, t, 12, size * 1.5, color, 9);
  } else {
    const big = heavy ? Math.max(size, 150) : size;
    const grown = 0.45 + 0.55 * burst(Math.min(1, t * 2));
    ctx.globalAlpha = 1 - t ** 2;
    lit(ctx, () => shine(ctx, x, y, big * 1.7 * grown, color));
    // The blow comes from the other side.
    const side = on === 'enemy' ? 1 : -1;
    if (t < 0.6) {
      ctx.globalAlpha = 1 - t / 0.6;
      slash(ctx, [x - side * big * 0.95, y - big * 0.6], [x + side * big * 0.8, y + big * 0.65], big * 0.15, side * -big * 0.3, color, Math.min(1, 0.4 + t * 5));
    }
    ctx.globalAlpha = Math.max(0, 1 - t * 1.8);
    star(ctx, x, y, big * grown, 9, 0.3, color);
    star(ctx, x, y, big * 0.68 * grown, 9, 0.3, '#fff7d6');
    ctx.globalAlpha = 1 - t;
    sparks(ctx, x, y, t, heavy ? 30 : 16, big * 1.5, color);
    if (heavy || kind === 'critical') {
      ctx.strokeStyle = '#fff0b8';
      ctx.lineWidth = 12 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(x, y, big * (0.5 + 1.1 * burst(t)), 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Green light from the ground, and small crosses that rise. */
function drawHealing(ctx: Pen, body: Box, t: number, color: string): void {
  ctx.save();
  groundLight(ctx, body, t, color);
  ctx.restore();
  for (let n = 0; n < 10; n++) {
    const part = between(t, 0.35 * some(n + 2), 0.65 + 0.35 * some(n + 2));
    const x = body.x + body.width * (0.1 + 0.8 * some(n + 12));
    const y = body.y + body.height * (1 - 0.95 * part);
    const size = 5 + 6 * some(n + 5);
    ctx.globalAlpha = wave(part);
    for (const [grow, fill] of [[2, '#0c4a12'], [0, n % 3 === 0 ? '#f4ffd8' : color]] as const) {
      fillBox(ctx, { x: x - size - grow, y: y - size * 0.35 - grow, width: 2 * size + 2 * grow, height: size * 0.7 + 2 * grow }, fill);
      fillBox(ctx, { x: x - size * 0.35 - grow, y: y - size - grow, width: size * 0.7 + 2 * grow, height: 2 * size + 2 * grow }, fill);
    }
  }
}

export function drawEffect(ctx: Pen, layer: 'behind' | 'front', skill: SkillId, view: EffectView): void {
  const effect = EFFECTS[skill];
  const paint = (layer === 'behind' ? BEHIND : FRONT)[skill];
  if (!effect || !paint || view.time >= effect.time) return;
  ctx.save();
  paint(ctx, view, effect.wait, effect.time);
  ctx.restore();
}
