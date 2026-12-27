// Cuts the pieces of the painted interface kit out of their two sheets.
//
//   npm run cut-ui -- "path/to/folder"     the folder with ui_stone_sheet.png and ui_button_sheet.png
//
// The numbers are places on those two sheets. A new sheet needs new numbers.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cutOut } from './cutout.mjs';
import { decodePng, encodePng } from './png.mjs';

/** box is where the drawing sits on the sheet: left, top, right and bottom. The pieces have the same order. */
const SHEETS = {
  ui_stone_sheet: {
    box: [68, 101, 2101, 611],
    scale: 0.5,
    pieces: {
      ui_corner_stone: [68, 109, 520, 561],
      ui_edge_stone: [664, 279, 832, 403],
      ui_ornament_stone: [824, 253, 1312, 403],
    },
  },
  // The same sheet again: the plain stone is shown much bigger, so it keeps all its dots.
  fill: {
    file: 'ui_stone_sheet',
    box: [68, 101, 2101, 611],
    scale: 1,
    pieces: { ui_fill_stone: [1611, 121, 2081, 591] },
  },
  ui_button_sheet: {
    box: [113, 48, 1423, 974],
    scale: 0.75,
    pieces: {
      ui_button_normal: [113, 48, 1423, 332],
      ui_button_pressed: [113, 368, 1423, 652],
      ui_button_disabled: [113, 690, 1423, 974],
    },
  },
};

/** A part of a picture, smaller. Every new dot is the average of the old dots under it. */
export function crop({ width, data }, [left, top, right, bottom], scale) {
  const size = { width: Math.round((right - left) * scale), height: Math.round((bottom - top) * scale) };
  const out = new Uint8Array(size.width * size.height * 4);
  for (let y = 0; y < size.height; y++) {
    for (let x = 0; x < size.width; x++) {
      const sum = [0, 0, 0, 0];
      let count = 0;
      for (let v = Math.floor(y / scale); v < (y + 1) / scale && top + v < bottom; v++) {
        for (let u = Math.floor(x / scale); u < (x + 1) / scale && left + u < right; u++) {
          const at = ((top + v) * width + left + u) * 4;
          for (let n = 0; n < 3; n++) sum[n] += data[at + n] * data[at + 3];
          sum[3] += data[at + 3];
          count++;
        }
      }
      const to = (y * size.width + x) * 4;
      for (let n = 0; n < 3; n++) out[to + n] = sum[3] > 0 ? Math.round(sum[n] / sum[3]) : 0;
      out[to + 3] = Math.round(sum[3] / count);
    }
  }
  return { ...size, data: out };
}

function main([folder = 'art/raw/ui']) {
  const to = fileURLToPath(new URL('../public/art/', import.meta.url));
  for (const [name, { file = name, box, scale, pieces }] of Object.entries(SHEETS)) {
    const height = box[3] - box[1];
    const { image } = cutOut(decodePng(readFileSync(join(folder, `${file}.png`))), { height });
    if (Math.abs(image.width - (box[2] - box[0])) > 4) throw new Error(`${file} is another drawing. Measure it again.`);
    for (const [piece, place] of Object.entries(pieces)) {
      const moved = place.map((value, n) => value - box[n % 2]);
      moved[2] = Math.min(moved[2], image.width);
      moved[3] = Math.min(moved[3], image.height);
      const cut = crop(image, moved, scale);
      writeFileSync(join(to, `${piece}.png`), encodePng(cut));
      console.log(`${piece}: ${cut.width} x ${cut.height}`);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
