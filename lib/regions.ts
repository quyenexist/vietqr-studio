import type { ColorPart, Design } from "./design";
import type { Placement } from "./compose";
import type { RenderedQr } from "./render";
import { UNIT } from "./shapes";

/** Layers the user can pick on the canvas. "image" is the logo in the centre. */
export type LayerId = ColorPart | "image";

/** Layers made of separate parts that can have their own colour. */
type SplitLayer = "dots" | "eyeFrame" | "eyeBall" | "smallEye";

export interface Point {
  x: number;
  y: number;
}

export interface Selection {
  /** "area" is a hand-drawn selection that may span layers. */
  layer: LayerId | "area";
  /** Parts under the pointer or inside the drawn area. */
  keys: string[];
  /** Colour the whole layer instead of only `keys`. */
  whole: boolean;
}

export const partKey = (layer: SplitLayer, ...at: number[]) => `${layer}:${at.join(",")}`;

/** Screen position, as a fraction of the artboard, to a position on the code's own canvas. */
export function toQrPoint(
  at: Point,
  rendered: RenderedQr,
  photo: { width: number; height: number } | null,
  placement: Placement,
): Point {
  if (!photo) return { x: at.x * rendered.width, y: at.y * rendered.height };
  const scale = (placement.size * Math.min(photo.width, photo.height)) / rendered.width;
  const dx = (at.x - placement.x) * photo.width;
  const dy = (at.y - placement.y) * photo.height;
  const angle = (-placement.rotation * Math.PI) / 180;
  return {
    x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / scale + rendered.width / 2,
    y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / scale + rendered.height / 2,
  };
}

const toModules = ({ x, y }: Point, { margin }: RenderedQr): Point => ({
  x: (x - margin) / UNIT,
  y: (y - margin) / UNIT,
});

const eyeOrigins = (size: number): [number, number][] => [
  [0, 0],
  [size - 7, 0],
  [0, size - 7],
];

const isInBox = ({ x, y }: Point, left: number, top: number, size: number) =>
  x >= left && y >= top && x < left + size && y < top + size;

const isUnderLogo = (x: number, y: number, { qr, logoModules }: RenderedQr) =>
  logoModules > 0 &&
  Math.max(Math.abs(x + 0.5 - qr.size / 2), Math.abs(y + 0.5 - qr.size / 2)) < logoModules / 2 + 0.3;

function patternAt(at: Point, { qr }: RenderedQr): { layer: SplitLayer; key: string } | null {
  const eye = eyeOrigins(qr.size).findIndex(([x, y]) => isInBox(at, x, y, 7));
  if (eye >= 0) {
    const [x, y] = eyeOrigins(qr.size)[eye];
    const layer = isInBox(at, x + 2, y + 2, 3) ? "eyeBall" : "eyeFrame";
    return { layer, key: partKey(layer, eye) };
  }
  const small = qr.smallEyes.findIndex(([x, y]) => isInBox(at, x, y, 5));
  return small >= 0 ? { layer: "smallEye", key: partKey("smallEye", small) } : null;
}

const isDot = (x: number, y: number, rendered: RenderedQr) =>
  rendered.qr.isDark(x, y) &&
  !rendered.qr.isEye(x, y) &&
  !rendered.qr.isSmallEye(x, y) &&
  !isUnderLogo(x, y, rendered);

/** Dots are small, so a near miss still picks the closest one. */
function nearestDot(at: Point, rendered: RenderedQr): string | null {
  let best: { distance: number; key: string } | null = null;
  for (let y = Math.floor(at.y) - 2; y <= Math.floor(at.y) + 2; y++) {
    for (let x = Math.floor(at.x) - 2; x <= Math.floor(at.x) + 2; x++) {
      const distance = Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y);
      if (isDot(x, y, rendered) && (!best || distance < best.distance)) {
        best = { distance, key: partKey("dots", x, y) };
      }
    }
  }
  return best?.key ?? null;
}

/** What a tap at `point` selects; null outside the code's canvas. */
export function selectAt(point: Point, rendered: RenderedQr): Selection | null {
  const { width, height, qr, logoModules, ringRadius } = rendered;
  if (point.x < 0 || point.y < 0 || point.x > width || point.y > height) return null;
  const whole = (layer: LayerId): Selection => ({ layer, keys: [], whole: true });
  if (point.y > width - UNIT && height > width) return whole("caption");

  const at = toModules(point, rendered);
  const middle = qr.size / 2;
  if (logoModules > 0 && isInBox(at, middle - logoModules / 2, middle - logoModules / 2, logoModules)) {
    return whole("image");
  }
  const pattern = patternAt(at, rendered);
  if (pattern) return { layer: pattern.layer, keys: [pattern.key], whole: true };
  if (isInBox(at, 0, 0, qr.size)) {
    const key = nearestDot(at, rendered);
    return { layer: "dots", keys: key ? [key] : [], whole: true };
  }
  const isInRing = Math.hypot(at.x - middle, at.y - middle) < ringRadius && !isInBox(at, -3, -3, qr.size + 6);
  return whole(isInRing ? "decoration" : "background");
}

/** Parts whose centre lies inside the rectangle between two points. */
export function keysInArea(from: Point, to: Point, rendered: RenderedQr): string[] {
  const a = toModules({ x: Math.min(from.x, to.x), y: Math.min(from.y, to.y) }, rendered);
  const b = toModules({ x: Math.max(from.x, to.x), y: Math.max(from.y, to.y) }, rendered);
  const contains = (x: number, y: number) => x >= a.x && x <= b.x && y >= a.y && y <= b.y;
  const { qr } = rendered;
  const keys: string[] = [];
  eyeOrigins(qr.size).forEach(([x, y], i) => {
    if (contains(x + 3.5, y + 3.5)) keys.push(partKey("eyeFrame", i), partKey("eyeBall", i));
  });
  qr.smallEyes.forEach(([x, y], i) => {
    if (contains(x + 2.5, y + 2.5) && !isUnderLogo(x + 2, y + 2, rendered)) keys.push(partKey("smallEye", i));
  });
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (contains(x + 0.5, y + 0.5) && isDot(x, y, rendered)) keys.push(partKey("dots", x, y));
    }
  }
  return keys;
}

/** Parts touched by a brush dragged from one point to another. `radius` is in modules. */
export function keysAlong(from: Point, to: Point, radius: number, rendered: RenderedQr): string[] {
  const start = toModules(from, rendered);
  const end = toModules(to, rendered);
  const steps = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) * 2));
  const keys = new Set<string>();
  for (let i = 0; i <= steps; i++) {
    const at = {
      x: start.x + ((end.x - start.x) * i) / steps,
      y: start.y + ((end.y - start.y) * i) / steps,
    };
    const pattern = patternAt(at, rendered);
    if (pattern) keys.add(pattern.key);
    for (let y = Math.floor(at.y - radius); y <= at.y + radius; y++) {
      for (let x = Math.floor(at.x - radius); x <= at.x + radius; x++) {
        const isNear = Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) <= radius;
        if (isNear && isDot(x, y, rendered)) keys.add(partKey("dots", x, y));
      }
    }
  }
  return [...keys];
}

/** Gives parts their own colour; null returns them to their layer's colour. */
export function paintKeys(design: Design, keys: string[], color: string | null): Design {
  if (keys.every((key) => (design.overrides[key] ?? null) === color)) return design;
  const overrides = { ...design.overrides };
  for (const key of keys) {
    if (color === null) delete overrides[key];
    else overrides[key] = color;
  }
  return { ...design, overrides };
}

/** Colours a whole layer, including parts that had their own colour. */
export function paintLayer(design: Design, layer: ColorPart, color: string): Design {
  const overrides = Object.fromEntries(
    Object.entries(design.overrides).filter(([key]) => !key.startsWith(`${layer}:`)),
  );
  return {
    ...design,
    overrides,
    colors: { ...design.colors, [layer]: color, ...(layer === "dots" && { dotsEnd: null }) },
    transparent: layer === "background" ? false : design.transparent,
    // A new background is something to adapt to; any other colour is a choice of its own.
    autoColor: layer === "background" && design.autoColor,
  };
}

export function paintSelection(design: Design, selection: Selection, color: string): Design {
  const { layer, keys, whole } = selection;
  if (!whole || layer === "area") return paintKeys(design, keys, color);
  return layer === "image" ? design : paintLayer(design, layer, color);
}

export function selectionColor(design: Design, { layer, keys, whole }: Selection): string | null {
  const first = keys[0];
  if (!whole && first) {
    return design.overrides[first] ?? design.colors[first.split(":")[0] as SplitLayer];
  }
  return layer === "area" || layer === "image" ? null : design.colors[layer];
}

const box = (x: number, y: number, size: number) => `M${x} ${y}h${size}v${size}h${-size}z`;

/** Outline of the selection, in the code's own canvas units. */
export function selectionOutline({ layer, keys, whole }: Selection, rendered: RenderedQr): string {
  const { margin, qr, codeSize, width, height, logoModules, ringRadius } = rendered;
  const moduleBox = (x: number, y: number, size: number) =>
    box(margin + x * UNIT, margin + y * UNIT, size * UNIT);
  const partBox = (key: string) => {
    const [part, position] = key.split(":");
    const [x, y = 0] = position.split(",").map(Number);
    if (part === "dots") return moduleBox(x, y, 1);
    if (part === "smallEye") return qr.smallEyes[x] ? moduleBox(...qr.smallEyes[x], 5) : "";
    const [left, top] = eyeOrigins(qr.size)[x];
    return part === "eyeBall" ? moduleBox(left + 2, top + 2, 3) : moduleBox(left, top, 7);
  };
  if (!whole) return keys.map(partBox).join("");
  switch (layer) {
    case "eyeFrame":
    case "eyeBall":
      return [0, 1, 2].map((i) => partBox(partKey(layer, i))).join("");
    case "smallEye":
      return qr.smallEyes.map((_, i) => partBox(partKey("smallEye", i))).join("");
    case "dots":
      return box(margin, margin, codeSize);
    case "image":
      return moduleBox((qr.size - logoModules) / 2, (qr.size - logoModules) / 2, logoModules);
    case "decoration": {
      const r = ringRadius * UNIT;
      return `M${width / 2 - r} ${width / 2}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    }
    case "caption":
      return `M${margin} ${width - UNIT}H${width - margin}V${height - UNIT / 2}H${margin}z`;
    default:
      return `M2 2H${width - 2}V${height - 2}H2z`;
  }
}
