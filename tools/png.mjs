// Reads and writes PNG files with nothing but Node. Pictures are { width, height, data },
// where data holds red, green, blue and alpha for each dot.
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

/** The guess of the PNG format for a value, from its left, upper and upper left neighbours. */
function paeth(a, b, c) {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function guess(filter, a, b, c) {
  switch (filter) {
    case 0: return 0;
    case 1: return a;
    case 2: return b;
    case 3: return (a + b) >> 1;
    case 4: return paeth(a, b, c);
    default: throw new Error('This PNG is damaged.');
  }
}

export function decodePng(bytes) {
  const file = Buffer.from(bytes);
  if (!SIGNATURE.every((value, i) => file[i] === value)) throw new Error('This is not a PNG file.');
  let header = null;
  const parts = [];
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at);
    const type = file.toString('latin1', at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') header = body;
    if (type === 'IDAT') parts.push(body);
    at += 12 + length;
  }
  const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const [depth, color, , , interlace] = header.subarray(8);
  const channels = { 2: 3, 6: 4 }[color];
  if (depth !== 8 || !channels || interlace) throw new Error('Save this PNG with 8-bit colours, not interlaced.');

  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  let above = new Uint8Array(stride);
  const data = new Uint8Array(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    const filter = raw[start];
    const row = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const [a, c] = i < channels ? [0, 0] : [row[i - channels], above[i - channels]];
      row[i] = raw[start + 1 + i] + guess(filter, a, above[i], c);
    }
    for (let x = 0; x < width; x++) {
      for (let n = 0; n < channels; n++) data[(y * width + x) * 4 + n] = row[x * channels + n];
    }
    above = row;
  }
  return { width, height, data };
}

export function encodePng({ width, height, data }) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const value = (row, i) => (row < 0 || i < 0 ? 0 : data[row * stride + i]);
    // Of the five ways to write a row, the one with the smallest numbers packs best.
    let best = Infinity;
    for (let filter = 0; filter <= 4; filter++) {
      const row = Buffer.alloc(stride + 1);
      row[0] = filter;
      let size = 0;
      for (let i = 0; i < stride; i++) {
        row[i + 1] = value(y, i) - guess(filter, value(y, i - 4), value(y - 1, i), value(y - 1, i - 4));
        size += Math.min(row[i + 1], 256 - row[i + 1]);
      }
      if (size >= best) continue;
      best = size;
      row.copy(raw, y * (stride + 1));
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from(SIGNATURE),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type, body) {
  const inner = Buffer.concat([Buffer.from(type, 'latin1'), body]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(inner));
  return Buffer.concat([length, inner, check]);
}
