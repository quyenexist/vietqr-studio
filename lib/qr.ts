import { encode } from "uqr";

export type Ecc = "M" | "Q" | "H";

export interface QrMatrix {
  size: number;
  /** Dark module; false outside the code. */
  isDark: (x: number, y: number) => boolean;
  isEye: (x: number, y: number) => boolean;
  isSmallEye: (x: number, y: number) => boolean;
  /** Any fixed pattern drawn as a unit: eyes, their separators and small eyes. */
  isPattern: (x: number, y: number) => boolean;
  /** Top-left corners of the 5x5 alignment patterns. */
  smallEyes: [x: number, y: number][];
}

/** Alignment patterns are 5x5 and sit on a grid defined by the QR version. */
function alignmentCenters(version: number, size: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const centers = [6];
  for (let at = size - 7; centers.length < count; at -= step) centers.splice(1, 0, at);
  return centers;
}

const cache = new Map<string, QrMatrix>();
const CACHE_LIMIT = 24;

/** Cached, because recolouring redraws the same code many times per second. */
export function createMatrix(text: string, ecc: Ecc): QrMatrix {
  const key = `${ecc}:${text}`;
  const matrix = cache.get(key) ?? encodeMatrix(text, ecc);
  cache.delete(key);
  cache.set(key, matrix);
  const oldest = cache.keys().next().value;
  if (cache.size > CACHE_LIMIT && oldest !== undefined) cache.delete(oldest);
  return matrix;
}

function encodeMatrix(text: string, ecc: Ecc): QrMatrix {
  const { data, size, version } = encode(text, { ecc, border: 0 });
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size;
  const isEyeZone = (x: number, y: number, width: number) =>
    inside(x, y) &&
    ((x < width && y < width) || (x >= size - width && y < width) || (x < width && y >= size - width));

  const centers = alignmentCenters(version, size);
  const smallEyes = centers
    .flatMap((y) => centers.map((x): [number, number] => [x - 2, y - 2]))
    .filter(([x, y]) => !isEyeZone(x + 2, y + 2, 7));
  const isSmallEye = (x: number, y: number) =>
    smallEyes.some(([left, top]) => x >= left && x < left + 5 && y >= top && y < top + 5);

  return {
    size,
    smallEyes,
    isDark: (x, y) => inside(x, y) && data[y][x],
    isEye: (x, y) => isEyeZone(x, y, 7),
    isSmallEye,
    isPattern: (x, y) => isEyeZone(x, y, 8) || isSmallEye(x, y),
  };
}
