export interface Picture {
  image: CanvasImageSource;
  /** The same shape, all white. Shown for a blink when the fighter is hit. */
  white: CanvasImageSource;
  width: number;
  height: number;
}

/** Gives a picture by its name, without .png or .jpg. Null means: draw the rectangle. */
export type Pictures = (name: string) => Picture | null;

type Load = (name: string, done: (picture: Picture | null) => void) => void;

/** Asks for each picture once, the first time it is needed. A missing one stays null. */
export function createPictures(load: Load, onChange: () => void): Pictures {
  const known = new Map<string, Picture | null>();
  return (name) => {
    if (!known.has(name)) {
      known.set(name, null);
      load(name, (picture) => {
        if (!picture) return;
        known.set(name, picture);
        onChange();
      });
    }
    return known.get(name)!;
  };
}

/** Loads from public/art. The path is relative, so it also works inside an app. */
export const loadPicture: Load = (name, done) => {
  const isBackground = name.startsWith('bg_');
  const image = new Image();
  image.onload = () => {
    const { naturalWidth: width, naturalHeight: height } = image;
    // Nobody hits a background, so it needs no white shape.
    done({ image, white: isBackground ? image : whiteShape(image, width, height), width, height });
  };
  image.onerror = () => done(null);
  image.src = `art/${name}.${isBackground ? 'jpg' : 'png'}`;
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
