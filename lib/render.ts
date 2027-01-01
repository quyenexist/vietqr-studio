import { PLACEHOLDER_PICTURE } from "./default-images";
import type { Caption, Design, StyleId } from "./design";
import { drawDoodles, noise, type DoodleDrawing, type Polyline } from "./doodles";
import { partKey } from "./regions";
import { createMatrix, type Ecc, type QrMatrix } from "./qr";
import {
  cat,
  circle,
  clover,
  diamond,
  drop,
  fish,
  flower,
  heart,
  hexagon,
  paw,
  roundedRect,
  scrap,
  sparkle,
  star,
  stitch,
  UNIT,
  type Corners,
} from "./shapes";

const QUIET_ZONE = 4;
const CAPTION_LINE = 3.2;

export interface RenderedQr {
  svg: string;
  /** SVG user units; multiply freely when rasterising. */
  width: number;
  height: number;
  /** Width of the code itself without margins, in the same units. */
  codeSize: number;
  /** Space around the code on each side. */
  margin: number;
  qr: QrMatrix;
  /** Width of the centre logo in modules; 0 without one. */
  logoModules: number;
  /** Radius in modules of the decorative circle; 0 without one. */
  ringRadius: number;
}

type EyeShape = "rounded" | "circle" | "leaf" | "square";

/** Styles not listed here have rounded eyes. */
const EYE_SHAPES: Partial<Record<StyleId, EyeShape>> = {
  classic: "square",
  dots: "circle",
  fluid: "circle",
  leaf: "leaf",
  flower: "circle",
  clover: "leaf",
  paw: "circle",
  fish: "circle",
  drop: "circle",
  round: "circle",
  bubbles: "circle",
  stitch: "square",
};

/** Styles that only need one shape per dark module. */
const STAMPS: Partial<Record<StyleId, (cx: number, cy: number, scale: number) => string>> = {
  diamond,
  hexagon,
  heart,
  star,
  flower,
  clover,
  paw,
  cat,
  fish,
  drop,
  sparkle,
  stitch,
  dots: (cx, cy, scale) => circle(cx, cy, 4.6 * scale),
  round: (cx, cy, scale) => circle(cx, cy, 4.5 * scale),
  halftone: (cx, cy, scale) => circle(cx, cy, HALFTONE_RADIUS * scale),
};

/** The logo in the centre of the code; "halftone" has no room for one. */
export const centerLogo = ({ style, logo }: Design): string | null => (style === "halftone" ? null : logo);

export function chooseEcc(design: Design): Ecc {
  if (design.style === "halftone") return "Q";
  const ecc = design.style === "doodle" ? "Q" : "M";
  if (!centerLogo(design)) return ecc;
  return design.logoSize <= 0.2 ? "Q" : "H";
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function eyeCorners(shape: EyeShape, size: number): Corners {
  if (shape === "circle") return [size / 2, size / 2, size / 2, size / 2];
  if (shape === "square") return [0, 0, 0, 0];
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

/** A piece of a stripe; `before` and `after` tell whether the stripe goes on. */
function stripe(x: number, y: number, scale: number, vertical: boolean, before: boolean, after: boolean): string {
  const thickness = 8.2 * scale;
  const inset = (UNIT - thickness) / 2;
  const start = before ? 0 : thickness / 2;
  const end = after ? 0 : thickness / 2;
  return vertical
    ? roundedRect(x * UNIT + inset, y * UNIT, thickness, [start, start, end, end], UNIT)
    : roundedRect(x * UNIT, y * UNIT + inset, UNIT, [start, end, end, start], thickness);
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
  /** Filled shapes by colour. */
  fill: Map<string, string>;
  /** Stroked lines by colour. */
  stroke: Map<string, string>;
  /** Light dots that keep light modules readable over a picture. */
  light: string;
}

function addPath(paths: Map<string, string>, color: string, path: string): void {
  paths.set(color, (paths.get(color) ?? "") + path);
}

/** One <path> per colour, so parts with their own colour stay cheap. */
function drawPaths(paths: Map<string, string>, attributes = ""): string {
  return [...paths].map(([color, path]) => `<path d="${path}" fill="${color}"${attributes}/>`).join("");
}

const doodleCache = new WeakMap<QrMatrix, DoodleDrawing>();

function getDoodles(qr: QrMatrix): DoodleDrawing {
  const drawing = doodleCache.get(qr) ?? drawDoodles(qr, DOODLE_CLEARANCE);
  doodleCache.set(qr, drawing);
  return drawing;
}

const HALFTONE_RADIUS = 3.3;
const DOODLE_STROKE = 4.6;
/** In modules, from a light module's centre to the middle of a stroke. */
const DOODLE_CLEARANCE = 0.45;

function drawModules(qr: QrMatrix, design: Design, paint: string, isHidden: (x: number, y: number) => boolean): Layers {
  const { style, dotScale: scale } = design;
  const layers: Layers = { fill: new Map(), stroke: new Map(), light: "" };
  const colorOf = (x: number, y: number) => design.overrides[partKey("dots", x, y)] ?? paint;
  const doodles = style === "doodle" ? getDoodles(qr) : null;
  for (const line of doodles?.lines ?? []) {
    // A stroke crosses several modules; the one under its middle decides the colour.
    const [x, y] = line[Math.floor(line.length / 2)];
    addPath(layers.stroke, colorOf(Math.floor(x), Math.floor(y)), strokePath(line));
  }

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
      const add = (path: string) => addPath(layers.fill, colorOf(x, y), path);
      const isFilled = (i: number, j: number) => qr.isDark(i, j) && isDrawn(i, j);
      const drawStamp = STAMPS[style];
      if (drawStamp) {
        add(drawStamp(cx, cy, scale));
        continue;
      }
      switch (style) {
        case "classic":
          add(roundedRect(cx - 5 * scale, cy - 5 * scale, UNIT * scale, [0, 0, 0, 0]));
          break;
        case "rows":
          add(stripe(x, y, scale, false, isFilled(x - 1, y), isFilled(x + 1, y)));
          break;
        case "columns":
          add(stripe(x, y, scale, true, isFilled(x, y - 1), isFilled(x, y + 1)));
          break;
        case "bubbles":
          add(circle(cx, cy, (3.7 + noise(x, y) * 1.5) * scale));
          break;
        case "confetti":
          add(scrap(cx, cy, scale, (noise(x, y) - 0.5) * 1.2));
          break;
        case "gradient":
        case "fluid":
        case "leaf":
          // Joined shapes only connect at full size.
          add(scale === 1 ? joinedModule(qr, x, y, style === "leaf") : circle(cx, cy, 5 * scale));
          break;
        case "doodle": {
          if (doodles?.covered(x, y)) break;
          add(circle(cx, cy, 3.6 * scale));
          // Link some neighbours with a slanted dash so the filler looks hand drawn.
          const [nx, ny] = noise(x, y) < 0.5 ? [x + 1, y] : [x, y + 1];
          if (qr.isDark(nx, ny) && isDrawn(nx, ny) && noise(y, x) < 0.6) {
            const link: Polyline = [
              [x + 0.5, y + 0.5],
              [nx + 0.5, ny + 0.5],
            ];
            addPath(layers.stroke, colorOf(x, y), strokePath(link));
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

  const logo = centerLogo(design);
  const logoModules = logo ? qr.size * design.logoSize : 0;
  const middle = qr.size / 2;
  const isHidden = (x: number, y: number) =>
    logoModules > 0 &&
    Math.abs(x + 0.5 - middle) < logoModules / 2 + 0.3 &&
    Math.abs(y + 0.5 - middle) < logoModules / 2 + 0.3;

  const paint = colors.dotsEnd ? "url(#dots)" : colors.dots;
  const layers = drawModules(qr, design, paint, isHidden);
  const shape = EYE_SHAPES[style] ?? "rounded";
  const eyes = [
    [0, 0],
    [codeSize - 7 * UNIT, 0],
    [0, codeSize - 7 * UNIT],
  ];
  const smallEyes = qr.smallEyes.map(([x, y], index) => ({ x, y, index })).filter(
    ({ x, y }) => ![x, x + 4].some((i) => [y, y + 4].some((j) => isHidden(i, j))) && !isHidden(x + 2, y + 2),
  );
  const ballSize = 3 * UNIT;
  const eyeFrames = new Map<string, string>();
  const eyeBalls = new Map<string, string>();
  const smallEyePaths = new Map<string, string>();
  eyes.forEach(([x, y], i) => {
    addPath(eyeFrames, design.overrides[partKey("eyeFrame", i)] ?? colors.eyeFrame, ring(x, y, 7, shape));
    const ball = roundedRect(x + 2 * UNIT, y + 2 * UNIT, ballSize, eyeCorners(shape, ballSize));
    addPath(eyeBalls, design.overrides[partKey("eyeBall", i)] ?? colors.eyeBall, ball);
  });
  for (const { x, y, index } of smallEyes) {
    const path =
      ring(x * UNIT, y * UNIT, 5, shape) + circle((x + 2.5) * UNIT, (y + 2.5) * UNIT, UNIT / 2);
    addPath(smallEyePaths, design.overrides[partKey("smallEye", index)] ?? colors.smallEye, path);
  }

  const gradient = colors.dotsEnd
    ? `<defs><linearGradient id="dots" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${codeSize}" y2="${codeSize}"><stop stop-color="${colors.dots}"/><stop offset="1" stop-color="${colors.dotsEnd}"/></linearGradient></defs>`
    : "";

  let picture = "";
  if (style === "halftone") {
    const plates = [
      ...eyes.map(([x, y]) => roundedRect(x - UNIT / 2, y - UNIT / 2, 8 * UNIT, eyeCorners(shape, 8 * UNIT))),
      ...smallEyes.map(({ x, y }) => roundedRect(x * UNIT, y * UNIT, 5 * UNIT, eyeCorners(shape, 5 * UNIT))),
    ].join("");
    picture =
      `<image href="${escapeXml(design.picture ?? PLACEHOLDER_PICTURE)}" width="${codeSize}" height="${codeSize}" preserveAspectRatio="xMidYMid slice"/>` +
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
    ? drawCaption(caption, width, captionTop - UNIT, colors.caption)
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
    drawPaths(layers.fill) +
    [...layers.stroke]
      .map(
        ([color, path]) =>
          `<path d="${path}" fill="none" stroke="${color}" stroke-width="${DOODLE_STROKE * design.dotScale}" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
      .join("") +
    drawPaths(eyeFrames, ' fill-rule="evenodd"') +
    drawPaths(eyeBalls) +
    drawPaths(smallEyePaths, ' fill-rule="evenodd"') +
    logoSvg +
    `</g>${text_.svg}</svg>`;
  return {
    svg,
    width,
    height,
    codeSize,
    margin,
    qr,
    logoModules,
    ringRadius: style === "round" ? ringRadius : 0,
  };
}
