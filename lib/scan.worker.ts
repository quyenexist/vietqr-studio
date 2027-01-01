/// <reference lib="webworker" />
import { prepareZXingModule, readBarcodes, type ReadResult } from "zxing-wasm/reader";
import {
  CONDITION_IDS,
  type CancelRequest,
  type ConditionId,
  type InspectOutcome,
  type ReadErrorCode,
  type ScanOutcome,
  type WorkerRequest,
  type WorkerResponse,
} from "./scan-types";
import { parsePayload } from "./vietqr";

prepareZXingModule({ overrides: { locateFile: () => "/zxing_reader.wasm" } });

type Canvas = OffscreenCanvas;

function createCanvas(width: number, height: number): [Canvas, OffscreenCanvasRenderingContext2D] {
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available");
  context.imageSmoothingQuality = "high";
  return [canvas, context];
}

/** Halves step by step, because one large downscale skips pixels in some browsers. */
function resize(source: ImageBitmap | Canvas, scale: number): Canvas {
  let current: ImageBitmap | Canvas = source;
  const width = source.width * Math.min(scale, 1);
  const height = source.height * Math.min(scale, 1);
  while (current.width / 2 > width) {
    const [half, context] = createCanvas(current.width / 2, current.height / 2);
    context.drawImage(current, 0, 0, half.width, half.height);
    current = half;
  }
  const [canvas, context] = createCanvas(width, height);
  context.drawImage(current, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const pixels = (canvas: Canvas) => {
  const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
  return context.getImageData(0, 0, canvas.width, canvas.height);
};

/** Separable Gaussian; canvas `filter` is missing in Safari. */
function blur(image: ImageData, sigma: number): ImageData {
  const radius = Math.ceil(sigma * 3);
  const kernel = Array.from({ length: 2 * radius + 1 }, (_, i) =>
    Math.exp(-((i - radius) ** 2) / (2 * sigma * sigma)),
  );
  const total = kernel.reduce((sum, weight) => sum + weight, 0);
  const { width, height } = image;
  const pass = (from: Uint8ClampedArray, dx: number, dy: number) => {
    const to = new Uint8ClampedArray(from.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = Math.min(width - 1, Math.max(0, x + k * dx));
          const sy = Math.min(height - 1, Math.max(0, y + k * dy));
          const at = (sy * width + sx) * 4;
          const weight = kernel[k + radius];
          r += from[at] * weight;
          g += from[at + 1] * weight;
          b += from[at + 2] * weight;
        }
        const at = (y * width + x) * 4;
        to[at] = r / total;
        to[at + 1] = g / total;
        to[at + 2] = b / total;
        to[at + 3] = 255;
      }
    }
    return to;
  };
  const output = new ImageData(width, height);
  output.data.set(pass(pass(image.data, 1, 0), 0, 1));
  return output;
}

function rotate(source: Canvas, degrees: number): Canvas {
  const angle = (degrees * Math.PI) / 180;
  const { width, height } = source;
  const [canvas, context] = createCanvas(
    width * Math.cos(angle) + height * Math.sin(angle),
    width * Math.sin(angle) + height * Math.cos(angle),
  );
  context.fillStyle = "#888";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(angle);
  context.drawImage(source, -width / 2, -height / 2);
  return canvas;
}

async function compress(source: Canvas): Promise<Canvas> {
  const blob = await source.convertToBlob({ type: "image/jpeg", quality: 0.3 });
  return resize(await createImageBitmap(blob), 1);
}

function dim(image: ImageData): ImageData {
  for (let i = 0; i < image.data.length; i++) {
    if (i % 4 !== 3) image.data[i] = image.data[i] * 0.45 + 20;
  }
  return image;
}

/** Keep in step with CONDITIONS in tests/scan-helpers.ts. Sizes are for the code's own width. */
async function applyCondition(image: ImageBitmap, codePixels: number, id: ConditionId): Promise<ImageData> {
  const at = (target: number) => resize(image, target / codePixels);
  switch (id) {
    case "original":
      return pixels(at(codePixels));
    case "small":
      return pixels(at(180));
    case "blur":
      return blur(pixels(at(330)), 2);
    case "rotated":
      return pixels(rotate(at(410), 12));
    case "jpeg":
      return pixels(await compress(at(295)));
    case "dim":
      return dim(pixels(at(330)));
  }
}

function read(image: ImageData, tryInvert: boolean): Promise<ReadResult[]> {
  return readBarcodes(image, { formats: ["QRCode"], tryHarder: true, tryInvert, returnErrors: true });
}

function findError(results: ReadResult[], payload: string): ReadErrorCode | null {
  const readable = results.filter((result) => result.isValid);
  // Any other code in the picture could be scanned by mistake, so it fails the check too.
  if (readable.some((result) => result.text !== payload)) return "QR_MISMATCH";
  if (readable.length > 0) return null;
  return results.length > 0 ? "QR_DAMAGED" : "QR_NOT_FOUND";
}

let cancelBefore = 0;

/** Lets a waiting cancel message through between two scans. */
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

async function scan(id: number, image: ImageBitmap, payload: string, codePixels: number): Promise<ScanOutcome> {
  const passed: ConditionId[] = [];
  const errors = new Set<ReadErrorCode>();
  for (const condition of CONDITION_IDS) {
    await nextTask();
    if (id < cancelBefore) throw new Error("Cancelled");
    // Light codes on dark backgrounds fail on purpose: many bank apps cannot read them.
    const error = findError(await read(await applyCondition(image, codePixels, condition), false), payload);
    if (error) errors.add(error);
    else passed.push(condition);
  }
  const error = (["QR_MISMATCH", "QR_DAMAGED", "QR_NOT_FOUND"] as const).find((code) => errors.has(code));
  return { passed, error };
}

async function inspect(image: ImageBitmap): Promise<InspectOutcome> {
  const results: ReadResult[] = [];
  for (const size of [1600, 800, 400]) {
    const scale = size / Math.max(image.width, image.height);
    if (scale >= 2) continue;
    results.push(...(await read(pixels(resize(image, scale)), true)));
    if (results.some((result) => result.isValid)) break;
  }
  const readable = results.filter((result) => result.isValid).map((result) => parsePayload(result.text));
  const transfer = readable.find((result) => result.ok);
  if (transfer) return transfer;
  const broken = readable.find((result) => !result.ok && result.code === "CRC_INVALID");
  if (broken ?? readable[0]) return (broken ?? readable[0]) as InspectOutcome;
  return { ok: false, code: results.length > 0 ? "QR_DAMAGED" : "QR_NOT_FOUND" };
}

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = async ({ data }: MessageEvent<WorkerRequest | CancelRequest>) => {
  if (data.type === "cancel") {
    cancelBefore = data.before;
    return;
  }
  const reply = (response: WorkerResponse) => self.postMessage(response);
  try {
    if (data.type === "scan") {
      const outcome = await scan(data.id, data.image, data.payload, data.codePixels);
      reply({ id: data.id, type: "scan", outcome });
    } else {
      reply({ id: data.id, type: "inspect", outcome: await inspect(data.image) });
    }
  } catch (error) {
    reply({ id: data.id, type: "error", message: String(error) });
  } finally {
    data.image.close();
  }
};
