export interface Picture {
  image: CanvasImageSource;
  /** The same shape, all white. Shown for a blink when the fighter is hit. */
  white: CanvasImageSource;
  width: number;
  height: number;
}

/** Gives a picture by its name, without .png or .jpg. Null means: draw the rectangle. */
export type Pictures = (name: string) => Picture | null;

/** All pictures of the game, and what is known about them. */
export interface PictureStore extends Pictures {
  /** True when it has come, or when it is certain that it never will. */
  isSettled(name: string): boolean;
  /** Lets go of the places, people and enemies that are not in this list. */
  keepPlaces(names: string[]): void;
}

const PLACES = /^(bg|enemy|person|object)_/;

type Load = (name: string, done: (picture: Picture | null) => void) => void;

/** Asks for each picture once, the first time it is needed. A missing one stays null. */
export function createPictures(load: Load, onChange: () => void): PictureStore {
  const known = new Map<string, Picture | null>();
  const settled = new Set<string>();
  const pictures: Pictures = (name) => {
    if (!known.has(name)) {
      known.set(name, null);
      load(name, (picture) => {
        settled.add(name);
        // It may have been let go while it was loading.
        if (!picture || !known.has(name)) return;
        known.set(name, picture);
        onChange();
      });
    }
    return known.get(name)!;
  };
  return Object.assign(pictures, {
    isSettled: (name: string) => settled.has(name),
    keepPlaces(names: string[]) {
      for (const name of [...known.keys()]) {
        if (!PLACES.test(name) || names.includes(name)) continue;
        known.delete(name);
        settled.delete(name);
      }
    },
  });
}

/** Loads from public/art. The path is relative, so it also works inside an app. */
export const loadPicture: Load = (name, done) => {
  const image = new Image();
  image.onload = () => {
    const { naturalWidth: width, naturalHeight: height } = image;
    let white: CanvasImageSource | null = null;
    // Made when somebody is hit for the first time. For every picture of a zone it would fill the memory of a phone.
    done({ image, get white() { return (white ??= whiteShape(image, width, height)); }, width, height });
  };
  image.onerror = () => done(null);
  image.src = `art/${name}.${name.startsWith('bg_') ? 'jpg' : 'png'}`;
};

function whiteShape(image: HTMLImageElement, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  return canvas;
}
