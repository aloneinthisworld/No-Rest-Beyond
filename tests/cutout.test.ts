import { describe, expect, it } from 'vitest';
import { cutOut } from '../tools/cutout.mjs';
import { decodePng, encodePng } from '../tools/png.mjs';

type Color = [number, number, number];
const GREEN: Color = [3, 249, 5];
const FUR: Color = [180, 170, 165];

/** A picture made of letters: g is green, f is fur, and h is a hair that is half fur and half green. */
function picture(rows: string[], times = 1) {
  const colors: Record<string, Color> = { g: GREEN, f: FUR, h: [92, 210, 85], b: [12, 10, 11] };
  const big = rows.flatMap((row) => Array(times).fill([...row].flatMap((c) => Array(times).fill(c)))) as string[][];
  const data = new Uint8Array(big.flat().flatMap((c) => [...colors[c], 255]));
  return { width: big[0].length, height: big.length, data };
}
const at = ({ width, data }: { width: number; data: Uint8Array }, x: number, y: number) =>
  [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

describe('png files', () => {
  it('come back exactly as they were written', () => {
    const data = Uint8Array.from({ length: 7 * 5 * 4 }, (_, i) => (i * 37) % 256);
    const back = decodePng(encodePng({ width: 7, height: 5, data }));
    expect([back.width, back.height]).toEqual([7, 5]);
    expect([...back.data]).toEqual([...data]);
  });

  it('something that is not a png is refused', () => {
    expect(() => decodePng(new Uint8Array(40))).toThrow('not a PNG');
  });
});

describe('the cutout', () => {
  const block = ['gggggg', 'gffffg', 'gffffg', 'gffffg', 'gffffg', 'gggggg'];

  it('removes the green, crops, and makes the character as tall as asked', () => {
    const { image, warnings } = cutOut(picture(block, 20), { height: 40 });
    expect([image.width, image.height]).toEqual([40, 40]);
    expect(at(image, 20, 20)).toEqual([...FUR, 255]);
    expect(warnings).toEqual([]);
  });

  it('keeps dark places, like a nose', () => {
    const { image } = cutOut(picture(['gggg', 'gfbg', 'gffg', 'gggg'], 20), { height: 40 });
    expect(at(image, 30, 10)).toEqual([12, 10, 11, 255]);
  });

  it('a hair in front of green becomes half see-through, in the colour of the fur', () => {
    const { image } = cutOut(picture(['ggggg', 'gffhg', 'gffhg', 'ggggg'], 20), { height: 40 });
    const [r, g, b, alpha] = at(image, 50, 20);
    expect(alpha).toBeGreaterThan(105);
    expect(alpha).toBeLessThan(150);
    expect(g).toBeLessThanOrEqual(Math.max(r, b));
    expect(Math.abs(r - FUR[0])).toBeLessThan(12);
  });

  it('takes the green shine off the edge, and keeps yellow deep inside', () => {
    const shining = picture(['ggggg', 'gfffg', 'gfffg', 'gfffg', 'ggggg'], 20);
    const paint = (x: number, y: number, color: Color) => shining.data.set([...color, 255], (y * shining.width + x) * 4);
    for (let y = 20; y < 80; y++) paint(20, y, [180, 180, 100]);
    for (let y = 45; y < 55; y++) for (let x = 45; x < 55; x++) paint(x, y, [240, 200, 20]);
    const { image } = cutOut(shining, { height: 60 });
    expect(at(image, 0, 30)).toEqual([180, 140, 100, 255]);
    expect(at(image, 30, 30)).toEqual([240, 200, 20, 255]);
  });

  it('fills a small hole, and leaves a big gap between the legs open', () => {
    const small = picture(block, 20);
    for (const [x, y] of [[60, 60], [61, 60], [60, 61]]) small.data.set([...GREEN, 255], (y * small.width + x) * 4);
    expect(at(cutOut(small, { height: 80 }).image, 40, 40)).toEqual([...FUR, 255]);

    const legs = picture(['ggggg', 'gfffg', 'gfgfg', 'gfffg', 'ggggg'], 20);
    expect(at(cutOut(legs, { height: 60 }).image, 30, 30)[3]).toBe(0);
  });

  it('warns when something touches the border of the picture', () => {
    const sides = (rows: string[]) => cutOut(picture(rows, 20), { height: 40 }).warnings.join(' ');
    expect(sides(['ggg', 'gfg', 'gfg'])).toMatch(/bottom/);
    expect(sides(['gfg', 'gfg', 'ggg'])).toMatch(/top/);
    expect(sides(['ggg', 'ffg', 'ggg'])).toMatch(/left/);
  });

  it('refuses a picture without a green background', () => {
    expect(() => cutOut(picture(['bbb', 'bfb', 'bbb'], 20), { height: 40 })).toThrow('green');
  });
});
