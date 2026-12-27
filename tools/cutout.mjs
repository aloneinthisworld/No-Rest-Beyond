// Cuts painted characters out of their green background, ready for the game.
//
//   npm run cutout                                     every picture in art/raw
//   npm run cutout -- "path/to/folder"                 every picture in another folder
//   npm run cutout -- "path/to/folder" hero_rose_usual only this one
//
// The pictures go to public/art under the same name, 400 dots tall. The game draws them at 200.
// art/raw stays out of the public repository, because the raw pictures are big.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from './png.mjs';

const HEIGHT = 400;
const NAME = /^(?!bg_)[a-z0-9]+_[a-z0-9]+_[a-z0-9]+\.png$/;
/** Less green than this is dust on the character, and more than the second is dust on the background. */
const CLEAN = [0.06, 0.94];
/** In a raw picture: holes and loose specks up to this many dots are mistakes, not part of the drawing. */
const SMALL_HOLE = 60;
const SPECK = 40;
/** The background shines this many dots deep into the edge of the character. */
const EDGE = 14;
/** Closer to the border than this counts as touching it. */
const BORDER = 2;

/** How much greener a dot is than any other colour. Fur, skin, gold and cloth are never greener. */
const greenness = (data, i) => data[i + 1] - Math.max(data[i], data[i + 2]);

/** The usual background colour, taken from the border of the picture. */
function findBackground({ width, height, data }) {
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) border.push(y * width, y * width + width - 1);
  const middle = (n) => border.map((dot) => data[dot * 4 + n]).sort((a, b) => a - b)[border.length >> 1];
  const color = [middle(0), middle(1), middle(2)];
  if (greenness(color, 0) < 100) throw new Error('The background is not flat green.');
  return color;
}

/** Groups of neighbouring dots for which is(dot) is true. */
function groups(width, height, is) {
  const seen = new Uint8Array(width * height);
  const found = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !is(start)) continue;
    const group = [start];
    seen[start] = 1;
    for (let n = 0; n < group.length; n++) {
      for (const next of neighbours(group[n], width, height)) {
        if (seen[next] || !is(next)) continue;
        seen[next] = 1;
        group.push(next);
      }
    }
    found.push(group);
  }
  return found;
}

function neighbours(dot, width, height) {
  const x = dot % width;
  const list = [];
  if (x > 0) list.push(dot - 1);
  if (x < width - 1) list.push(dot + 1);
  if (dot >= width) list.push(dot - width);
  if (dot < width * (height - 1)) list.push(dot + width);
  return list;
}

export function cutOut(picture, { height: tall = HEIGHT } = {}) {
  const { width, height, data } = picture;
  const background = findBackground(picture);
  const full = greenness(background, 0);
  // From here on, colours are plain numbers and alpha goes from 0 to 1.
  const alpha = new Float32Array(width * height);
  const color = new Float32Array(width * height * 3);

  for (let dot = 0; dot < alpha.length; dot++) {
    const share = Math.min(1, Math.max(0, greenness(data, dot * 4) / full));
    alpha[dot] = Math.min(1, Math.max(0, 1 - (share - CLEAN[0]) / (CLEAN[1] - CLEAN[0])));
    if (alpha[dot] === 0) continue;
    // Take the green out of a mixed dot, so that no green edge is left.
    const own = Math.max(0.1, 1 - share);
    for (let n = 0; n < 3; n++) {
      color[dot * 3 + n] = Math.min(255, Math.max(0, (data[dot * 4 + n] - share * background[n]) / own));
    }
    color[dot * 3 + 1] = Math.min(color[dot * 3 + 1], Math.max(color[dot * 3], color[dot * 3 + 2]));
  }
  cleanEdge(width, height, alpha, color);
  fillHoles(width, height, alpha, color);
  for (const group of groups(width, height, (dot) => alpha[dot] > 0)) {
    if (group.length <= SPECK) for (const dot of group) alpha[dot] = 0;
  }

  const box = findBox(width, height, alpha);
  const size = { width: Math.max(1, Math.round((box.width * tall) / box.height)), height: tall };
  return { image: shrink(width, alpha, color, box, size), warnings: touching(box, width, height) };
}

/** Near the background, green may not be stronger than the middle of red and blue. That takes away the
 *  last green shine, and leaves orange, grey and brown as they are. Yellow eyes are too deep inside. */
function cleanEdge(width, height, alpha, color) {
  let ring = [];
  const near = new Uint8Array(alpha.length);
  for (let dot = 0; dot < alpha.length; dot++) {
    if (alpha[dot] >= 0.5) continue;
    near[dot] = 1;
    ring.push(dot);
  }
  for (let depth = 0; depth < EDGE; depth++) {
    const next = [];
    for (const dot of ring) {
      for (const n of neighbours(dot, width, height)) if (!near[n]) next.push(n), (near[n] = 1);
    }
    ring = next;
  }
  for (let dot = 0; dot < alpha.length; dot++) {
    if (!near[dot]) continue;
    const limit = (color[dot * 3] + color[dot * 3 + 2]) / 2;
    color[dot * 3 + 1] = Math.min(color[dot * 3 + 1], limit);
  }
}

/** A small hole gets the colour of what is around it. Big gaps, like between legs, stay open. */
function fillHoles(width, height, alpha, color) {
  for (const hole of groups(width, height, (dot) => alpha[dot] < 0.5)) {
    if (hole.length > SMALL_HOLE) continue;
    const inside = new Set(hole);
    const around = hole.flatMap((dot) => neighbours(dot, width, height)).filter((dot) => !inside.has(dot));
    for (let n = 0; n < 3; n++) {
      const average = around.reduce((sum, dot) => sum + color[dot * 3 + n], 0) / around.length;
      for (const dot of hole) color[dot * 3 + n] = average;
    }
    for (const dot of hole) alpha[dot] = 1;
  }
}

function findBox(width, height, alpha) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let dot = 0; dot < alpha.length; dot++) {
    if (alpha[dot] < 0.1) continue;
    const x = dot % width;
    const y = (dot - x) / width;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) throw new Error('There is only background in this picture.');
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function touching(box, width, height) {
  const sides = {
    left: box.left < BORDER,
    top: box.top < BORDER,
    right: box.left + box.width > width - BORDER,
    bottom: box.top + box.height > height - BORDER,
  };
  return Object.keys(sides)
    .filter((side) => sides[side])
    .map((side) => `The character touches the ${side} border, so a part may be cut off.`);
}

/** Every new dot is the average of the old dots under it. See-through dots count less for the colour. */
function shrink(width, alpha, color, box, size) {
  const data = new Uint8Array(size.width * size.height * 4);
  const [stepX, stepY] = [box.width / size.width, box.height / size.height];
  const covers = (from, to, at) => Math.min(to, at + 1) - Math.max(from, at);
  for (let y = 0; y < size.height; y++) {
    const [y0, y1] = [y * stepY, (y + 1) * stepY];
    for (let x = 0; x < size.width; x++) {
      const [x0, x1] = [x * stepX, (x + 1) * stepX];
      const sum = [0, 0, 0];
      let seen = 0;
      for (let v = Math.floor(y0); v < Math.min(y1, box.height); v++) {
        for (let u = Math.floor(x0); u < Math.min(x1, box.width); u++) {
          const dot = (box.top + v) * width + box.left + u;
          const weight = covers(y0, y1, v) * covers(x0, x1, u) * alpha[dot];
          seen += weight;
          for (let n = 0; n < 3; n++) sum[n] += weight * color[dot * 3 + n];
        }
      }
      const at = (y * size.width + x) * 4;
      data[at + 3] = Math.round((255 * seen) / (stepX * stepY));
      if (data[at + 3] > 0) for (let n = 0; n < 3; n++) data[at + n] = Math.round(sum[n] / seen);
    }
  }
  return { width: size.width, height: size.height, data };
}

function main([folder = 'art/raw', ...names]) {
  const to = fileURLToPath(new URL('../public/art/', import.meta.url));
  const files = readdirSync(folder)
    .filter((file) => file.endsWith('.png'))
    .filter((file) => names.length === 0 || names.includes(file.replace('.png', '')));
  if (files.length === 0) throw new Error(`There is no such picture in ${folder}.`);
  for (const file of files) {
    if (!NAME.test(file)) {
      console.warn(`${file}: skipped. The name needs three parts, like hero_rose_usual.png.`);
      continue;
    }
    const { image, warnings } = cutOut(decodePng(readFileSync(join(folder, file))));
    writeFileSync(join(to, file), encodePng(image));
    console.log(`${file}: ${image.width} x ${image.height}`);
    for (const warning of warnings) console.warn(`  Warning: ${warning}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
