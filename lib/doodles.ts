import type { QrMatrix } from "./qr";

export type Point = [x: number, y: number];
export type Polyline = Point[];

interface Doodle {
  /** Width and height in modules. */
  size: [width: number, height: number];
  lines: Polyline[];
}

const arc = (cx: number, cy: number, r: number, from: number, to: number): Polyline =>
  Array.from({ length: 13 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / 12) * Math.PI) / 180;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  });

const starLine = (cx: number, cy: number, outer: number, inner: number, tips: number): Polyline =>
  Array.from({ length: tips * 2 + 1 }, (_, i) => {
    const angle = (i * Math.PI) / tips - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  });

const heartLine = (w: number, h: number): Polyline =>
  Array.from({ length: 33 }, (_, i) => {
    const t = (i / 32) * 2 * Math.PI;
    const x = Math.sin(t) ** 3;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
    return [w / 2 + (x * w) / 2, h * 0.44 - (y * h) / 1.85];
  });

const DOODLES: Doodle[] = [
  { size: [8, 7.5], lines: [heartLine(8, 7.5)] },
  {
    size: [9, 5.5],
    lines: [[[1.6, 5.3], ...arc(1.9, 3.7, 1.6, 100, 265), ...arc(4.3, 2.4, 2.2, 190, 335), ...arc(7.1, 3.6, 1.8, 285, 440), [1.6, 5.3]]],
  },
  { size: [8, 8], lines: [starLine(4, 4.2, 4.1, 1.9, 5)] },
  {
    size: [8, 8.5],
    lines: [
      [[0.2, 4], [4, 0.3], [7.8, 4]],
      [[1.2, 3.4], [1.2, 8.2], [6.8, 8.2], [6.8, 3.4]],
      [[3.2, 8.2], [3.2, 5.7], [4.9, 5.7], [4.9, 8.2]],
    ],
  },
  {
    size: [9, 5],
    lines: [
      [...arc(3.5, 5.2, 4.1, 215, 325), [9, 4.6], [9, 0.4], ...arc(3.5, -0.2, 4.1, 35, 145), [0.1, 2.8]],
    ],
  },
  {
    size: [8, 8],
    lines: [
      [[0.4, 7], [0.4, 0.4], [2.6, 2.3], [5.4, 2.3], [7.6, 0.4], [7.6, 7], [6.6, 7.8], [1.4, 7.8], [0.4, 7]],
      [[3, 5.4], [4, 6.2], [5, 5.4]],
    ],
  },
  { size: [5, 5], lines: [starLine(2.5, 2.5, 2.5, 1.1, 4)] },
  { size: [5, 5], lines: [heartLine(5, 5)] },
  { size: [5, 7.5], lines: [arc(2.5, 2.5, 2.3, 90, 450), [[2.5, 4.8], [3.1, 5.8], [2, 6.6], [2.6, 7.4]]] },
];

/** Cheap deterministic noise, so the same code always gets the same drawing. */
export function noise(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const STEP = 0.12;

function sample(line: Polyline): Polyline {
  const points: Polyline = [];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1];
    const [x1, y1] = line[i];
    const count = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / STEP));
    for (let k = i === 1 ? 0 : 1; k <= count; k++) {
      points.push([x0 + ((x1 - x0) * k) / count, y0 + ((y1 - y0) * k) / count]);
    }
  }
  return points;
}

export interface DoodleDrawing {
  lines: Polyline[];
  /** True for modules whose centre already sits under a stroke. */
  covered: (x: number, y: number) => boolean;
}

/**
 * Places line drawings on the code. Strokes break wherever they would come within
 * `clearance` of a light module's centre, because that is the spot scanners sample.
 */
export function drawDoodles(qr: QrMatrix, clearance: number): DoodleDrawing {
  const { size } = qr;
  const isSafe = ([x, y]: Point) => {
    const column = Math.floor(x);
    const row = Math.floor(y);
    if (column < 0 || row < 0 || column >= size || row >= size) return false;
    for (let j = row - 1; j <= row + 1; j++) {
      for (let i = column - 1; i <= column + 1; i++) {
        const near = Math.hypot(x - i - 0.5, y - j - 0.5) < clearance;
        if (near && !qr.isDark(i, j)) return false;
      }
    }
    return true;
  };

  const taken = new Uint8Array(size * size);
  const isFree = (left: number, top: number, width: number, height: number) => {
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) {
        if (x >= size || y >= size || taken[y * size + x] || qr.isPattern(x, y)) return false;
      }
    }
    return true;
  };

  const lines: Polyline[] = [];
  const covered = new Set<number>();
  const sampled = DOODLES.map((doodle) => ({ ...doodle, lines: doodle.lines.map(sample) }));

  // Three passes: each doodle goes where the largest share of its outline survives.
  for (let pass = 0; pass < 3; pass++) {
    for (const { size: box, lines: outline } of sampled) {
      const width = Math.ceil(box[0]);
      const height = Math.ceil(box[1]);
      const points = outline.flat().filter((_, i) => i % 3 === 0);
      let best = { score: 0.62, left: -1, top: -1 };
      for (let top = 0; top + height <= size; top++) {
        for (let left = 0; left + width <= size; left++) {
          if (!isFree(left, top, width, height)) continue;
          const kept = points.filter(([x, y]) => isSafe([x + left, y + top])).length;
          const score = kept / points.length;
          if (score > best.score) best = { score, left, top };
        }
      }
      if (best.left < 0) continue;

      for (let y = best.top; y < best.top + height; y++) {
        for (let x = best.left; x < best.left + width; x++) taken[y * size + x] = 1;
      }
      for (const line of outline) {
        let run: Polyline = [];
        const flush = () => {
          if (run.length > 3) {
            lines.push(run);
            for (const [x, y] of run) {
              if (Math.hypot((x % 1) - 0.5, (y % 1) - 0.5) < 0.14) {
                covered.add(Math.floor(y) * size + Math.floor(x));
              }
            }
          }
          run = [];
        };
        for (const [x, y] of line) {
          const point: Point = [x + best.left, y + best.top];
          if (isSafe(point)) run.push(point);
          else flush();
        }
        flush();
      }
    }
  }
  return { lines, covered: (x, y) => covered.has(y * size + x) };
}
