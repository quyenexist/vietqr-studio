import type { Caption, Design } from "./design";
import { createDesign } from "./design";
import { designImage, renderQr, type RenderedQr } from "./render";
import type { CauseCode, ScanOutcome } from "./scan-types";
import { CONDITION_IDS } from "./scan-types";
import { scanImage } from "./scanner";

/** Exported width of a standalone code. */
const QR_EXPORT_WIDTH = 1200;

/** Where the code sits on a photo. Fractions of the photo, so they are independent of screen size. */
export interface Placement {
  /** Centre of the code. */
  x: number;
  y: number;
  /** Code width relative to the photo's shorter side. */
  size: number;
  /** Degrees. */
  rotation: number;
  /** Soft light plate between photo and code. */
  plate: boolean;
}

export const DEFAULT_PLACEMENT: Placement = { x: 0.5, y: 0.5, size: 0.6, rotation: 0, plate: false };
export const PLATE_OPACITY = 0.82;
/** Relative to the code's width. */
export const PLATE_RADIUS = 0.05;

export interface Photo {
  canvas: HTMLCanvasElement;
  url: string;
}

export interface Artwork {
  payload: string;
  design: Design;
  caption?: Caption;
  photo: Photo | null;
  placement: Placement;
}

export interface Output {
  canvas: HTMLCanvasElement;
  /** Width in pixels of the code itself, without margins. */
  codePixels: number;
}

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");
  context.imageSmoothingQuality = "high";
  return [canvas, context];
}

async function loadSvg(svg: string, width: number, height: number): Promise<HTMLImageElement> {
  // Explicit pixel size keeps the vector sharp when it is drawn larger than its view box.
  const sized = svg.replace(/width="[\d.]+" height="[\d.]+"/, `width="${width}" height="${height}"`);
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (svg.includes("<image")) {
      // Safari resolves decode() before nested images are ready; a first draw triggers them.
      createCanvas(8, 8)[1].drawImage(image, 0, 0, 8, 8);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function drawQr(rendered: RenderedQr): Promise<Output> {
  const width = QR_EXPORT_WIDTH;
  const height = Math.round((rendered.height / rendered.width) * width);
  const image = await loadSvg(rendered.svg, width, height);
  const [canvas, context] = createCanvas(width, height);
  context.drawImage(image, 0, 0, width, height);
  return { canvas, codePixels: (rendered.codeSize / rendered.width) * width };
}

/** Draws exactly what the user exports. */
export async function drawArtwork({ payload, design, caption, photo, placement }: Artwork): Promise<Output> {
  const rendered = renderQr(payload, design, caption);
  if (!photo) return drawQr(rendered);

  const [canvas, context] = createCanvas(photo.canvas.width, photo.canvas.height);
  context.drawImage(photo.canvas, 0, 0);
  const width = placement.size * Math.min(canvas.width, canvas.height);
  const height = (rendered.height / rendered.width) * width;
  const image = await loadSvg(rendered.svg, Math.ceil(width), Math.ceil(height));
  context.translate(placement.x * canvas.width, placement.y * canvas.height);
  context.rotate((placement.rotation * Math.PI) / 180);
  if (design.transparent && placement.plate) {
    context.globalAlpha = PLATE_OPACITY;
    context.fillStyle = design.colors.background;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, width * PLATE_RADIUS);
    context.fill();
    context.globalAlpha = 1;
  }
  context.drawImage(image, -width / 2, -height / 2, width, height);
  return { canvas, codePixels: (rendered.codeSize / rendered.width) * width };
}

/** Transparent pixels would be read as black, so they are tested on white. */
function onWhite({ canvas }: Output): HTMLCanvasElement {
  const [copy, context] = createCanvas(canvas.width, canvas.height);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, copy.width, copy.height);
  context.drawImage(canvas, 0, 0);
  return copy;
}

export function scanOutput(output: Output, payload: string): Promise<ScanOutcome> {
  return scanImage(onWhite(output), payload, output.codePixels);
}

export const passesAll = (outcome: ScanOutcome) => outcome.passed.length === CONDITION_IDS.length;

/** True when a corner of the code (without its margin) lies outside the photo. */
export function isCropped(photo: { width: number; height: number }, placement: Placement, rendered: RenderedQr): boolean {
  const width = placement.size * Math.min(photo.width, photo.height);
  const scale = width / rendered.width;
  const half = (rendered.codeSize * scale) / 2;
  const angle = (placement.rotation * Math.PI) / 180;
  // The caption makes the picture taller, which moves the code above the centre.
  const shift = ((rendered.width - rendered.height) * scale) / 2;
  return [-half, half].some((dx) =>
    [shift - half, shift + half].some((dy) => {
      const x = placement.x * photo.width + dx * Math.cos(angle) - dy * Math.sin(angle);
      const y = placement.y * photo.height + dx * Math.sin(angle) + dy * Math.cos(angle);
      return x < 0 || y < 0 || x > photo.width || y > photo.height;
    }),
  );
}

/** Removes one factor at a time; the first removal that fixes the code is the likely cause. */
export async function findCause(artwork: Artwork, isStale: () => boolean): Promise<CauseCode | null> {
  const { design, photo, placement, payload, caption } = artwork;
  const rendered = renderQr(payload, design, caption);
  if (photo && isCropped(photo.canvas, placement, rendered)) return "QR_CROPPED";

  const fixes: [CauseCode, Artwork][] = [];
  if (designImage(design) && design.style !== "halftone") {
    const plain = design.style === "logo" ? "gradient" : design.style;
    fixes.push(["LOGO_TOO_BIG", { ...artwork, design: { ...design, style: plain, image: null } }]);
  }
  const contrast = createDesign("logo").colors;
  const darkColors = { ...contrast, background: "#ffffff", dots: "#000000", eyeFrame: "#000000", eyeBall: "#000000", smallEye: "#000000" };
  fixes.push(["LOW_CONTRAST", { ...artwork, design: { ...design, colors: darkColors, overrides: {} } }]);
  if (design.dotScale < 1) fixes.push(["DOT_TOO_SMALL", { ...artwork, design: { ...design, dotScale: 1 } }]);
  if (photo) fixes.push(["BUSY_BACKGROUND", { ...artwork, photo: null }]);

  for (const [cause, candidate] of fixes) {
    const outcome = await scanOutput(await drawArtwork(candidate), payload);
    if (isStale()) return null;
    if (passesAll(outcome)) return cause;
  }
  return null;
}
