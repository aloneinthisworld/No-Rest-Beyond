import type { Settings } from '../save/settings';
import { FONT, outline } from './draw';

/** Letters that appear in one second. */
const LETTERS = [28, 48, 90];
const SIZES = [24, 28, 32];
/** The average width of a letter of our font, as a share of its size. */
const LETTER_WIDTH = 0.5;

export const lettersPerSecond = ({ textSpeed }: Settings) => LETTERS[textSpeed];
export const talkSize = ({ textSize }: Settings) => SIZES[textSize];
export const fits = (width: number, size: number) => Math.floor(width / (size * LETTER_WIDTH));

/** Breaks words into lines that are never longer than this many letters. */
export function wrap(words: string, most: number): string[] {
  const lines: string[] = [];
  for (const word of words.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= most) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Italic letters for what an animal really says. Gives back how wide they are. */
export function italic(ctx: CanvasRenderingContext2D, words: string, x: number, y: number, size: number, color: string): number {
  ctx.font = `italic ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  outline(ctx, words, x, y, size);
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
  return ctx.measureText(words).width;
}
