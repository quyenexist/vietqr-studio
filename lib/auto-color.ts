import type { Design } from "./design";
import { partKey } from "./regions";
import type { RenderedQr } from "./render";
import { UNIT } from "./shapes";

type Rgb = [red: number, green: number, blue: number];

/** The part of ImageData needed here, so tests can pass plain objects. */
export interface Pixels {
  data: ArrayLike<number>;
  width: number;
  height: number;
}

/** Colour behind a point given in the code's own canvas units. */
export type Backdrop = (x: number, y: number) => Rgb;

const toLinear = (value: number) => (value <= 10.31 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
const fromLinear = (value: number) =>
  Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055));
const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function parseHex(hex: string): Rgb {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
}

const CONTRAST = 7;
/** Keeps the code clearly dark even on white. */
const MAX_LUMINANCE = 0.07;
/** Below this even black dots are hard to tell from the backdrop. */
const TOO_DARK = 0.2;
const MAX_DARK_SHARE = 0.01;
/** Similar backdrops share one colour, which keeps the SVG small. */
const COLOR_STEP = 24;

/** A dark, more saturated version of `backdrop`. Scanners expect dark dots, so it never goes lighter. */
export function contrastColor(backdrop: Rgb): string {
  const linear = backdrop.map((value) => toLinear(Math.min(255, Math.round(value / COLOR_STEP) * COLOR_STEP))) as Rgb;
  const light = luminance(linear);
  const target = Math.min(MAX_LUMINANCE, Math.max(0, (light + 0.05) / CONTRAST - 0.05));
  const vivid = linear.map((value) => Math.max(0, light + (value - light) * 4)) as Rgb;
  const scale = target / Math.max(luminance(vivid), 0.0001);
  return `#${vivid.map((value) => fromLinear(Math.min(1, value * scale)).toString(16).padStart(2, "0")).join("")}`;
}

function pixelAt({ data, width, height }: Pixels, x: number, y: number): Rgb {
  const column = Math.min(width - 1, Math.max(0, Math.floor(x)));
  const row = Math.min(height - 1, Math.max(0, Math.floor(y)));
  const at = (row * width + column) * 4;
  return [data[at], data[at + 1], data[at + 2]];
}

/** `placement` positions the code on the photo; see lib/compose.ts. */
export function photoBackdrop(
  photo: Pixels,
  placement: { x: number; y: number; size: number; rotation: number },
  { width, height }: RenderedQr,
): Backdrop {
  const scale = (placement.size * Math.min(photo.width, photo.height)) / width;
  const angle = (placement.rotation * Math.PI) / 180;
  return (x, y) => {
    const dx = (x - width / 2) * scale;
    const dy = (y - height / 2) * scale;
    return pixelAt(
      photo,
      placement.x * photo.width + dx * Math.cos(angle) - dy * Math.sin(angle),
      placement.y * photo.height + dx * Math.sin(angle) + dy * Math.cos(angle),
    );
  };
}

/** The halftone picture is cropped to the code's square; its margin shows `outside`. */
export function pictureBackdrop(picture: Pixels, { margin, codeSize }: RenderedQr, outside: Backdrop): Backdrop {
  const side = Math.min(picture.width, picture.height);
  return (x, y) => {
    const u = (x - margin) / codeSize;
    const v = (y - margin) / codeSize;
    if (u < 0 || v < 0 || u > 1 || v > 1) return outside(x, y);
    return pixelAt(picture, (picture.width - side) / 2 + u * side, (picture.height - side) / 2 + v * side);
  };
}

/** What is seen through a plate of `color`. */
export function throughPlate(backdrop: Backdrop, color: string, opacity: number): Backdrop {
  const plate = parseHex(color);
  return (x, y) => backdrop(x, y).map((value, i) => value * (1 - opacity) + plate[i] * opacity) as Rgb;
}

/** True when part of the code would sit on something too dark to scan. */
export function needsPlate(backdrop: Backdrop, { qr, margin }: RenderedQr): boolean {
  let dark = 0;
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      const color = backdrop(margin + (x + 0.5) * UNIT, margin + (y + 0.5) * UNIT);
      if (luminance(color.map(toLinear) as Rgb) < TOO_DARK) dark++;
    }
  }
  return dark > qr.size * qr.size * MAX_DARK_SHARE;
}

/** Recolours every part to stand out from what is right behind it. Parts painted by hand keep their colour. */
export function applyAutoColor(design: Design, backdrop: Backdrop, rendered: RenderedQr): Design {
  const { qr, margin, width, height } = rendered;
  const average = (left: number, top: number, columns: number, rows: number, step = UNIT): string => {
    const sum: Rgb = [0, 0, 0];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        backdrop(left + (x + 0.5) * step, top + (y + 0.5) * step).forEach((value, i) => (sum[i] += value));
      }
    }
    return contrastColor(sum.map((value) => value / (columns * rows)) as Rgb);
  };
  const behind = (x: number, y: number, size: number) => average(margin + x * UNIT, margin + y * UNIT, size, size);

  const overrides: Record<string, string> = {};
  const eyes = [
    [0, 0],
    [qr.size - 7, 0],
    [0, qr.size - 7],
  ];
  eyes.forEach(([x, y], i) => {
    overrides[partKey("eyeFrame", i)] = overrides[partKey("eyeBall", i)] = behind(x, y, 7);
  });
  qr.smallEyes.forEach(([x, y], i) => (overrides[partKey("smallEye", i)] = behind(x, y, 5)));
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      // A little wider than the dot, because its light neighbours matter too.
      if (qr.isDark(x, y) && !qr.isPattern(x, y)) overrides[partKey("dots", x, y)] = behind(x - 1, y - 1, 3);
    }
  }

  const main = behind(0, 0, qr.size);
  const captionRows = Math.max(1, Math.floor((height - width) / UNIT));
  return {
    ...design,
    overrides: { ...overrides, ...design.overrides },
    colors: {
      ...design.colors,
      dots: main,
      dotsEnd: null,
      eyeFrame: main,
      eyeBall: main,
      smallEye: main,
      decoration: main,
      caption: average(margin, width, qr.size, captionRows),
    },
  };
}
