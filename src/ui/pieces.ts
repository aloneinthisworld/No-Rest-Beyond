/** Where the parts are in the painted pictures of the interface, and how they are put together.
 *  Everything here is in dots of those pictures, unless it says game pixels. Nothing is ever stretched:
 *  a longer button or panel only gets more pieces. */
export const BUTTON = {
  width: 980,
  /** The ornaments reach over the frame. The frame itself begins at the top and is this tall. */
  top: 10.5,
  body: 196,
  end: 146,
  /** A straight part that can repeat, and the ornament in the middle: from and to. */
  plain: [130, 376],
  ornament: [375, 605],
  /** Neighbours melt into each other over this width. */
  soft: 18,
} as const;

export const PANEL = {
  /** Game pixels for one dot. */
  scale: 0.26,
  corner: 226,
  /** One tile of the plain stone, in game pixels. Big, so that nobody sees it repeat. */
  stone: 300,
  /** Ornaments reach this far over the frame. */
  over: { x: 12, y: 11 },
  soft: 24,
  /** An ornament sits in the middle of an edge that is at least this long, in game pixels. */
  ornamentFrom: 240,
  /** How far the top of the frame is from the top of the picture. */
  edgeTop: 1,
  ornamentTop: 14,
} as const;

export interface Piece {
  /** From where in the painting, and how wide. */
  from: number;
  wide: number;
  /** In game pixels, from the left end of the button. */
  x: number;
  turned: boolean;
  softLeft: boolean;
  softRight: boolean;
}

/** The pieces of a button, in the order they are drawn. The two ends come last. */
export function buttonPieces(width: number, height: number): Piece[] {
  const scale = height / BUTTON.body;
  const whole = width / scale;
  // Two ends that would meet are cut a little, and still melt into each other.
  const end = Math.min(BUTTON.end, (whole + BUTTON.soft) / 2);
  const [plainFrom, plainTo] = BUTTON.plain;
  const [ornamentFrom, ornamentTo] = BUTTON.ornament;
  const plain = plainTo - plainFrom;

  const pieces: Piece[] = [];
  const first = end - BUTTON.soft;
  const last = whole - end + BUTTON.soft;
  for (const { at, turned } of tiles(first, last, plain)) {
    const wide = Math.min(plain, last - at);
    // A turned piece shows its other end first.
    pieces.push({ from: turned ? plainTo - wide : plainFrom, wide, x: at * scale, turned, softLeft: false, softRight: false });
  }
  const ornament = ornamentTo - ornamentFrom;
  if (last - first >= ornament) {
    const x = ((whole - ornament) / 2) * scale;
    pieces.push({ from: ornamentFrom, wide: ornament, x, turned: false, softLeft: true, softRight: true });
  }
  pieces.push({ from: 0, wide: end, x: 0, turned: false, softLeft: false, softRight: true });
  pieces.push({ from: BUTTON.width - end, wide: end, x: (whole - end) * scale, turned: false, softLeft: true, softRight: false });
  return pieces;
}

/** How much of each corner is seen, in game pixels. */
export function panelCorner(width: number, height: number): number {
  return Math.min(PANEL.corner * PANEL.scale, Math.min(width, height) / 2 + PANEL.soft * PANEL.scale);
}

/** Places for a picture that repeats. Every second one is turned around. */
export function tiles(from: number, to: number, size: number): { at: number; turned: boolean }[] {
  const count = Math.max(0, Math.ceil((to - from) / size - 1e-9));
  return Array.from({ length: count }, (_, i) => ({ at: from + i * size, turned: i % 2 === 1 }));
}
