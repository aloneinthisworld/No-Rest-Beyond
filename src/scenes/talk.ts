import { HERO_NAMES, TALK_TEXTS } from '../data/texts';
import { PEOPLE } from '../data/people';
import type { HeroId } from '../data/balance';
import { END } from '../data/talk';
import type { Answer, Flag, Line, Talk } from '../data/talk';
import { COLORS, fillBox, text } from '../ui/draw';
import { button, panel } from '../ui/kit';
import type { Picture } from '../ui/pictures';
import { GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import { fits, italic, lettersPerSecond, talkSize, wrap } from '../ui/words';
import type { Panel } from './panel';
import { isEnter, numberOf } from './scene';
import type { App } from './scene';

const WINDOW: Box = { x: 20, y: 334, width: GAME_WIDTH - 40, height: 190 };
const FACE: Box = { x: 44, y: 358, width: 142, height: 142 };
const LEFT = 212;
const WORDS_WIDTH = WINDOW.x + WINDOW.width - LEFT - 34;
/** Held for longer than this, a finger makes the words run. */
const HOLD_FROM = 350;
const HOLD_TIMES = 5;
/** While a finger holds, the next line comes by itself after this. */
const HOLD_WAIT = 260;

/** Where the head is in the painting: a square, in dots of the painting. */
const HEADS: Record<HeroId, { x: number; y: number; size: number }> = {
  viktor: { x: 84, y: 0, size: 82 },
  rose: { x: 266, y: 0, size: 208 },
  dexter: { x: 290, y: 0, size: 212 },
  soraya: { x: 86, y: 0, size: 74 },
};

const isHero = (who: string): who is HeroId => who in HERO_NAMES;
export const speakerName = (who: string) => (isHero(who) ? HERO_NAMES[who] : PEOPLE[who].name);
const answerBox = (n: number, count: number): Box => ({ x: 470, y: WINDOW.y - (count - n) * 92, width: 456, height: 84 });

/** The line after this one, or null at the end. */
export function follow(talk: Talk, line: Line, goes = line.goes): Line | null {
  if (goes === END) return null;
  if (goes) return talk.find(({ id }) => id === goes) ?? null;
  return talk[talk.indexOf(line) + 1] ?? null;
}

/** A window with a face, a name and words that appear one by one. Done is told what to remember. */
export function createTalk({ pictures, settings }: App, talk: Talk, done: (flags: Flag[]) => void): Panel {
  let line: Line = talk[0];
  const flags: Flag[] = line.sets ? [line.sets] : [];
  /** Letters that are seen already. */
  let seen = 0;
  /** How long a finger has been held, or null. */
  let held: number | null = null;
  let waited = 0;
  const whole = () => (line.sound ? `${line.sound} ${line.says}` : line.says);
  const isWhole = () => seen >= whole().length;

  function goTo(next: Line | null): void {
    if (!next) return done(flags);
    line = next;
    if (line.sets) flags.push(line.sets);
    seen = waited = 0;
  }
  function goOn(): void {
    if (!isWhole()) seen = Infinity;
    else if (!line.answers) goTo(follow(talk, line));
  }
  function choose({ goes, sets }: Answer): void {
    if (sets) flags.push(sets);
    goTo(follow(talk, line, goes));
  }

  return {
    draw(ctx, time) {
      if (held !== null) held += time;
      const isHeld = held !== null && held > HOLD_FROM;
      seen += (time / 1000) * lettersPerSecond(settings) * (isHeld ? HOLD_TIMES : 1);
      if (isHeld && isWhole() && !line.answers) {
        waited += time;
        if (waited > HOLD_WAIT) goTo(follow(talk, line));
      }
      panel(ctx, WINDOW);
      drawFace(ctx, line.who, pictures(isHero(line.who) ? `hero_${line.who}_usual` : `person_${line.who}_idle`));
      text(ctx, speakerName(line.who), LEFT, WINDOW.y + 38, 24, COLORS.open, 'left');
      drawWords(ctx, line, seen, talkSize(settings));
      if (!isWhole()) return;
      if (line.answers) line.answers.forEach(({ says }, n) => button(ctx, answerBox(n, line.answers!.length), says, true));
      else text(ctx, TALK_TEXTS.more, WINDOW.x + WINDOW.width - 34, WINDOW.y + WINDOW.height - 26, 20, COLORS.open);
    },
    down(point) {
      held = 0;
      const answer = isWhole() && line.answers?.find((_, n) => isInside(point, answerBox(n, line.answers!.length)));
      if (answer) choose(answer);
      else goOn();
    },
    up() {
      held = null;
    },
    key(code) {
      const answer = isWhole() ? line.answers?.[isEnter(code) ? 0 : numberOf(code) - 1] : undefined;
      if (answer) choose(answer);
      else if (isEnter(code)) goOn();
    },
  };
}

function drawWords(ctx: CanvasRenderingContext2D, { sound, says }: Line, seen: number, size: number): void {
  const most = fits(WORDS_WIDTH, size);
  const lines = wrap(sound ? `${sound} ${says}` : says, most);
  let left = seen;
  let soundLeft = sound ? sound.length + 1 : 0;
  lines.forEach((words, n) => {
    const shown = words.slice(0, Math.max(0, Math.floor(left)));
    const y = WINDOW.y + 76 + n * size * 1.25;
    const noise = shown.slice(0, soundLeft);
    const width = noise ? italic(ctx, noise, LEFT, y, size, COLORS.dim) : 0;
    text(ctx, shown.slice(noise.length), LEFT + width, y, size, COLORS.bone, 'left');
    left -= words.length + 1;
    soundLeft = Math.max(0, soundLeft - words.length - 1);
  });
}

function drawFace(ctx: CanvasRenderingContext2D, who: string, picture: Picture | null): void {
  fillBox(ctx, FACE, COLORS.edge);
  const inside = { x: FACE.x + 2, y: FACE.y + 2, width: FACE.width - 4, height: FACE.height - 4 };
  fillBox(ctx, inside, COLORS.panelDim);
  if (!picture) {
    const body = isHero(who) ? COLORS[who] : COLORS.dim;
    fillBox(ctx, { x: FACE.x + 36, y: FACE.y + 40, width: 70, height: 100 }, body);
    return;
  }
  // People are painted from head to feet, so their head is in the upper middle.
  const side = Math.min(picture.width, picture.height * 0.4);
  const head = isHero(who) ? HEADS[who] : { x: (picture.width - side) / 2, y: 0, size: side };
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture.image, head.x, head.y, head.size, head.size, inside.x, inside.y, inside.width, inside.height);
  ctx.restore();
}
