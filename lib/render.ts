import { DEFAULT_LOGO, DEFAULT_PICTURE } from "./default-images";
import type { Caption, Design, StyleId } from "./design";
import { drawDoodles, noise, type Polyline } from "./doodles";
import { createMatrix, type Ecc, type QrMatrix } from "./qr";
import { circle, flower, heart, roundedRect, star, UNIT, type Corners } from "./shapes";

const QUIET_ZONE = 4;
const CAPTION_LINE = 3.2;

export interface RenderedQr {
  svg: string;
  /** SVG user units; multiply freely when rasterising. */
  width: number;
  height: number;
  /** Width of the code itself without margins, in the same units. */
  codeSize: number;
}

type EyeShape = "rounded" | "circle" | "leaf";

const EYE_SHAPES: Record<StyleId, EyeShape> = {
  heart: "rounded",
  gradient: "rounded",
  leaf: "leaf",
  halftone: "rounded",
  doodle: "rounded",
  logo: "circle",
  star: "rounded",
  round: "circle",
  flower: "circle",
};

/** The image under the code or in its centre; null when the design has none. */
export function designImage(design: Design): string | null {
  if (design.image) return design.image;
  if (design.style === "halftone") return DEFAULT_PICTURE;
  return design.style === "logo" ? DEFAULT_LOGO : null;
}

export function chooseEcc(design: Design): Ecc {
  if (design.style === "halftone" || design.style === "doodle") return "Q";
  if (!designImage(design)) return "M";
  return design.logoSize <= 0.2 ? "Q" : "H";
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function eyeCorners(shape: EyeShape, size: number): Corners {
  if (shape === "circle") return [size / 2, size / 2, size / 2, size / 2];
  const r = size * 0.28;
  return shape === "leaf" ? [0, size * 0.4, 0, size * 0.4] : [r, r, r, r];
}

/** A ring one module thick; the inner cut-out relies on fill-rule="evenodd". */
function ring(x: number, y: number, modules: number, shape: EyeShape): string {
  const outer = modules * UNIT;
  const inner = outer - 2 * UNIT;
  return (
    roundedRect(x, y, outer, eyeCorners(shape, outer)) +
    roundedRect(x + UNIT, y + UNIT, inner, eyeCorners(shape, inner))
  );
}

/** Modules that merge with their neighbours; only free-standing corners are rounded. */
function joinedModule(qr: QrMatrix, x: number, y: number, leaf: boolean): string {
  const drawn = (i: number, j: number) => qr.isDark(i, j) && !qr.isEye(i, j) && !qr.isSmallEye(i, j);
  const up = drawn(x, y - 1);
  const right = drawn(x + 1, y);
  const down = drawn(x, y + 1);
  const left = drawn(x - 1, y);
  const r = UNIT / 2;
  const corner = (a: boolean, b: boolean) => (a || b ? 0 : r);
  return roundedRect(x * UNIT, y * UNIT, UNIT, [
    corner(up, left),
    leaf ? 0 : corner(up, right),
    corner(down, right),
    leaf ? 0 : corner(down, left),
  ]);
}

function strokePath(line: Polyline): string {
  return `M${line.map(([x, y]) => `${Math.round(x * 1000) / 100} ${Math.round(y * 1000) / 100}`).join("L")}`;
}

interface Layers {
  /** Filled shapes in the dot colour. */
  fill: string;
  /** Stroked lines in the dot colour. */
  stroke: string;
  /** Light dots that keep light modules readable over a picture. */
  light: string;
}

const HALFTONE_RADIUS = 3.3;
const DOODLE_STROKE = 4.6;
/** In modules, from a light module's centre to the middle of a stroke. */
const DOODLE_CLEARANCE = 0.45;

function drawModules(qr: QrMatrix, design: Design, isHidden: (x: number, y: number) => boolean): Layers {
  const { style, dotScale: scale } = design;
  const layers: Layers = { fill: "", stroke: "", light: "" };
  const doodles =
    style === "doodle" ? drawDoodles(qr, DOODLE_CLEARANCE) : null;
  for (const line of doodles?.lines ?? []) layers.stroke += strokePath(line);

  const isDrawn = (x: number, y: number) =>
    !qr.isEye(x, y) && !qr.isSmallEye(x, y) && !isHidden(x, y);

  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (!isDrawn(x, y)) continue;
      const cx = (x + 0.5) * UNIT;
      const cy = (y + 0.5) * UNIT;
      if (!qr.isDark(x, y)) {
        if (style === "halftone") layers.light += circle(cx, cy, HALFTONE_RADIUS * scale);
        continue;
      }
      switch (style) {
        case "heart":
          layers.fill += heart(cx, cy, scale);
          break;
        case "star":
          layers.fill += star(cx, cy, scale);
          break;
        case "flower":
          layers.fill += flower(cx, cy, scale);
          break;
        case "halftone":
          layers.fill += circle(cx, cy, HALFTONE_RADIUS * scale);
          break;
        case "round":
          layers.fill += circle(cx, cy, 4.5 * scale);
          break;
        case "gradient":
        case "logo":
        case "leaf":
          // Joined shapes only connect at full size.
          layers.fill +=
            scale === 1
              ? joinedModule(qr, x, y, style === "leaf")
              : circle(cx, cy, 5 * scale);
          break;
        case "doodle": {
          if (doodles?.covered(x, y)) break;
          layers.fill += circle(cx, cy, 3.6 * scale);
          // Link some neighbours with a slanted dash so the filler looks hand drawn.
          const [nx, ny] = noise(x, y) < 0.5 ? [x + 1, y] : [x, y + 1];
          if (qr.isDark(nx, ny) && isDrawn(nx, ny) && noise(y, x) < 0.6) {
            layers.stroke += strokePath([
              [x + 0.5, y + 0.5],
              [nx + 0.5, ny + 0.5],
            ]);
          }
          break;
        }
      }
    }
  }
  return layers;
}

/** Random-looking dots between the code's quiet zone and an outer circle. */
function drawRing(size: number, radius: number, scale: number): string {
  let path = "";
  const middle = size / 2;
  const reach = Math.ceil(radius);
  for (let y = -reach; y < size + reach; y++) {
    for (let x = -reach; x < size + reach; x++) {
      const nearCode = x >= -3 && y >= -3 && x < size + 3 && y < size + 3;
      const inCircle = Math.hypot(x + 0.5 - middle, y + 0.5 - middle) < radius;
      if (!nearCode && inCircle && noise(x + 50, y + 50) < 0.52) {
        path += circle((x + 0.5) * UNIT, (y + 0.5) * UNIT, 4.5 * scale);
      }
    }
  }
  return path;
}

function drawCaption(caption: Caption, width: number, top: number, color: string): { svg: string; height: number } {
  const lines = [
    { text: caption.name, size: 2.5, weight: 700 },
    { text: caption.account, size: 2.3, weight: 600 },
    { text: caption.bank, size: 2, weight: 400 },
    { text: caption.amount, size: 2.3, weight: 700 },
  ].filter((line) => line.text);
  if (lines.length === 0) return { svg: "", height: 0 };

  const maxWidth = width * 0.9;
  const svg = lines
    .map(({ text, size, weight }, i) => {
      // 0.62em is a safe average glyph width, so long names shrink instead of overflowing.
      const fontSize = Math.min(size * UNIT, maxWidth / (text.length * 0.62));
      const y = top + (i + 0.7) * CAPTION_LINE * UNIT;
      return `<text x="${width / 2}" y="${y}" font-size="${fontSize.toFixed(1)}" font-weight="${weight}">${escapeXml(text)}</text>`;
    })
    .join("");
  return {
    svg: `<g fill="${color}" text-anchor="middle" font-family="'Be Vietnam Pro',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">${svg}</g>`,
    height: (lines.length * CAPTION_LINE + 1) * UNIT,
  };
}

export function renderQr(text: string, design: Design, caption?: Caption): RenderedQr {
  const { colors, style, transparent } = design;
  const qr = createMatrix(text, chooseEcc(design));
  const codeSize = qr.size * UNIT;
  const ringRadius = (qr.size * Math.SQRT2) / 2 + 3;
  const margin =
    style === "round" ? Math.ceil(ringRadius - qr.size / 2 + 2) * UNIT : QUIET_ZONE * UNIT;
  const width = codeSize + 2 * margin;

  const image = designImage(design);
  const logo = image && style !== "halftone" ? image : null;
  const logoModules = logo ? qr.size * design.logoSize : 0;
  const middle = qr.size / 2;
  const isHidden = (x: number, y: number) =>
    logoModules > 0 &&
    Math.abs(x + 0.5 - middle) < logoModules / 2 + 0.3 &&
    Math.abs(y + 0.5 - middle) < logoModules / 2 + 0.3;

  const layers = drawModules(qr, design, isHidden);
  const shape = EYE_SHAPES[style];
  const eyes = [
    [0, 0],
    [codeSize - 7 * UNIT, 0],
    [0, codeSize - 7 * UNIT],
  ];
  const smallEyes = qr.smallEyes.filter(
    ([x, y]) => ![x, x + 4].some((i) => [y, y + 4].some((j) => isHidden(i, j))) && !isHidden(x + 2, y + 2),
  );
  const ballSize = 3 * UNIT;
  const eyeFrames = eyes.map(([x, y]) => ring(x, y, 7, shape)).join("");
  const eyeBalls = eyes
    .map(([x, y]) => roundedRect(x + 2 * UNIT, y + 2 * UNIT, ballSize, eyeCorners(shape, ballSize)))
    .join("");
  const smallEyePath = smallEyes
    .map(
      ([x, y]) =>
        ring(x * UNIT, y * UNIT, 5, shape) + circle((x + 2.5) * UNIT, (y + 2.5) * UNIT, UNIT / 2),
    )
    .join("");

  const paint = colors.dotsEnd ? "url(#dots)" : colors.dots;
  const gradient = colors.dotsEnd
    ? `<defs><linearGradient id="dots" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${codeSize}" y2="${codeSize}"><stop stop-color="${colors.dots}"/><stop offset="1" stop-color="${colors.dotsEnd}"/></linearGradient></defs>`
    : "";

  let picture = "";
  if (style === "halftone" && image) {
    const plates = [
      ...eyes.map(([x, y]) => roundedRect(x - UNIT / 2, y - UNIT / 2, 8 * UNIT, eyeCorners(shape, 8 * UNIT))),
      ...smallEyes.map(([x, y]) => roundedRect(x * UNIT, y * UNIT, 5 * UNIT, eyeCorners(shape, 5 * UNIT))),
    ].join("");
    picture =
      `<image href="${escapeXml(image)}" width="${codeSize}" height="${codeSize}" preserveAspectRatio="xMidYMid slice"/>` +
      `<path d="${plates}${layers.light}" fill="${colors.background}"/>`;
  }

  let logoSvg = "";
  if (logo) {
    const size = logoModules * UNIT;
    const at = (codeSize - size) / 2;
    logoSvg = `<image href="${escapeXml(logo)}" x="${at}" y="${at}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const captionTop = codeSize + 2 * margin;
  const text_ = caption
    ? drawCaption(caption, width, captionTop - UNIT, colors.dots)
    : { svg: "", height: 0 };
  const height = width + text_.height;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    gradient +
    (transparent ? "" : `<rect width="${width}" height="${height}" fill="${colors.background}"/>`) +
    `<g transform="translate(${margin} ${margin})">` +
    picture +
    (style === "round"
      ? `<path d="${drawRing(qr.size, ringRadius, design.dotScale)}" fill="${colors.decoration}"/>`
      : "") +
    `<path d="${layers.fill}" fill="${paint}"/>` +
    (layers.stroke
      ? `<path d="${layers.stroke}" fill="none" stroke="${paint}" stroke-width="${DOODLE_STROKE * design.dotScale}" stroke-linecap="round" stroke-linejoin="round"/>`
      : "") +
    `<path d="${eyeFrames}" fill="${colors.eyeFrame}" fill-rule="evenodd"/>` +
    `<path d="${eyeBalls}" fill="${colors.eyeBall}"/>` +
    `<path d="${smallEyePath}" fill="${colors.smallEye}" fill-rule="evenodd"/>` +
    logoSvg +
    `</g>${text_.svg}</svg>`;
  return { svg, width, height, codeSize };
}
