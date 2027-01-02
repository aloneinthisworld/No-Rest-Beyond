// The game does not use these older sheets any more: src/ui/kit.ts draws the kit, and the icons are newer.
// Running this would put the older icons back.
//
// Cuts the pieces of the painted interface kit and the skill icons out of their sheets.
//
//   npm run cut-ui -- "path/to/folder"     the folder with the painted sheets
//
// The numbers are places on those sheets. A new sheet needs new numbers.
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

/** The squares have their own dark ground, so nothing is cut away, only their outermost dots. */
const ICONS = {
  ui_icons_first: {
    size: [1774, 887],
    side: 286,
    scale: 0.5,
    lefts: [68, 407, 746, 1084, 1421],
    tops: [93, 495],
    names: [
      ['bite_rose', 'shake_rose', 'bark_rose', 'happydance_rose', 'bonebreaker_rose'],
      ['timecut_viktor', 'slow_viktor', 'tinker_viktor', 'borrowedsecond_viktor', 'stop_viktor'],
    ],
  },
  ui_icons_second: {
    size: [1774, 887],
    side: 286,
    scale: 0.5,
    lefts: [69, 407, 745, 1083, 1420],
    tops: [93, 495],
    names: [
      ['scratch_dexter', 'shadowstep_dexter', 'gust_dexter', 'coolbreeze_dexter', 'dive_dexter'],
      ['rift_soraya', 'fold_soraya', 'swap_soraya', 'window_soraya', 'collapse_soraya'],
    ],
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

function save(folder, name, picture) {
  writeFileSync(join(folder, `${name}.png`), encodePng(picture));
  console.log(`${name}: ${picture.width} x ${picture.height}`);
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
      save(to, piece, cut);
    }
  }
  for (const [file, { size, side, scale, lefts, tops, names }] of Object.entries(ICONS)) {
    const sheet = decodePng(readFileSync(join(folder, `${file}.png`)));
    if (sheet.width !== size[0] || sheet.height !== size[1]) throw new Error(`${file} is another drawing. Measure it again.`);
    names.forEach((row, r) =>
      row.forEach((name, c) => {
        const [left, top] = [lefts[c], tops[r]];
        save(to, `icon_${name}`, crop(sheet, [left, top, left + side, top + side], scale));
      }),
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
