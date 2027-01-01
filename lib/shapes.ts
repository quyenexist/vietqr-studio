/** SVG path builders. One module is UNIT wide. */
export const UNIT = 10;

const round = (value: number) => Math.round(value * 100) / 100;

export type Corners = [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];

export function roundedRect(x: number, y: number, size: number, corners: Corners, height = size): string {
  const [tl, tr, br, bl] = corners;
  const arc = (r: number, dx: number, dy: number) =>
    r > 0 ? `a${round(r)} ${round(r)} 0 0 1 ${round(dx)} ${round(dy)}` : "";
  return (
    `M${round(x + tl)} ${round(y)}h${round(size - tl - tr)}${arc(tr, tr, tr)}` +
    `v${round(height - tr - br)}${arc(br, -br, br)}` +
    `h${round(-(size - br - bl))}${arc(bl, -bl, -bl)}` +
    `v${round(-(height - bl - tl))}${arc(tl, tl, -tl)}z`
  );
}

export function circle(cx: number, cy: number, r: number): string {
  return `M${round(cx - r)} ${round(cy)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0z`;
}

type Point = [x: number, y: number];

function polygon(cx: number, cy: number, points: Point[]): string {
  return `M${points.map(([x, y]) => `${round(cx + x)} ${round(cy + y)}`).join("L")}z`;
}

export function heart(cx: number, cy: number, scale: number): string {
  const p = (x: number, y: number) => `${round(cx + x * scale)} ${round(cy + y * scale)}`;
  return (
    `M${p(0, 4.7)}C${p(-2.2, 3)} ${p(-5, 0.9)} ${p(-5, -1.7)}` +
    `C${p(-5, -4.7)} ${p(-1.3, -5.3)} ${p(0, -2.9)}` +
    `C${p(1.3, -5.3)} ${p(5, -4.7)} ${p(5, -1.7)}` +
    `C${p(5, 0.9)} ${p(2.2, 3)} ${p(0, 4.7)}z`
  );
}

export function star(cx: number, cy: number, scale: number): string {
  return polygon(
    cx,
    cy + 0.3 * scale,
    Array.from({ length: 10 }, (_, i): Point => {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const radius = (i % 2 === 0 ? 5.3 : 3) * scale;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
  );
}

export function flower(cx: number, cy: number, scale: number): string {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    return circle(cx + Math.cos(angle) * 3.1 * scale, cy + Math.sin(angle) * 3.1 * scale, 1.75 * scale);
  });
  return petals.join("") + circle(cx, cy, 2 * scale);
}

/** A path template in module units around the centre, e.g. "M0 -5L5 0z". */
const stamp = (template: string) => {
  const parts = template.split(/(-?[\d.]+ -?[\d.]+)/);
  return (cx: number, cy: number, scale: number): string =>
    parts
      .map((part, i) => {
        if (i % 2 === 0) return part;
        const [x, y] = part.split(" ").map(Number);
        return `${round(cx + x * scale)} ${round(cy + y * scale)}`;
      })
      .join("");
};

export const diamond = stamp("M0 -5.5L5.5 0L0 5.5L-5.5 0z");
export const hexagon = stamp("M0 -5.2L4.5 -2.6L4.5 2.6L0 5.2L-4.5 2.6L-4.5 -2.6z");
export const sparkle = stamp("M0 -5.8Q1.7 -1.7 5.8 0Q1.7 1.7 0 5.8Q-1.7 1.7 -5.8 0Q-1.7 -1.7 0 -5.8z");
export const cat = stamp(
  "M-4.5 -4.9L-1.7 -3.1Q0 -3.5 1.7 -3.1L4.5 -4.9L4.7 0.5Q4.7 4.7 0 4.7Q-4.7 4.7 -4.7 0.5z",
);
export const fish = stamp("M-5.2 0Q-1.4 -9.2 2.6 -1.6L5.2 -4.2L4.4 0L5.2 4.2L2.6 1.6Q-1.4 9.2 -5.2 0z");
export const drop = stamp(
  "M0 -5.6C1.5 -3.4 4.5 -1.6 4.5 0.8C4.5 3.3 2.5 5 0 5C-2.5 5 -4.5 3.3 -4.5 0.8C-4.5 -1.6 -1.5 -3.4 0 -5.6z",
);
export const stitch = stamp(
  "M-4.8 -4.8L-2.4 -4.8L0 -2.4L2.4 -4.8L4.8 -4.8L4.8 -2.4L2.4 0L4.8 2.4L4.8 4.8L2.4 4.8L0 2.4L-2.4 4.8L-4.8 4.8L-4.8 2.4L-2.4 0L-4.8 -2.4z",
);

export function clover(cx: number, cy: number, scale: number): string {
  const leaves = [-1, 1].flatMap((dx) =>
    [-1, 1].map((dy) => circle(cx + dx * 2.3 * scale, cy + dy * 2.3 * scale, 2.5 * scale)),
  );
  return leaves.join("") + circle(cx, cy, 1.6 * scale);
}

const TOES: Point[] = [
  [-3.8, -1.7],
  [-1.4, -3.9],
  [1.4, -3.9],
  [3.8, -1.7],
];

export function paw(cx: number, cy: number, scale: number): string {
  const toes = TOES.map(([x, y]) => circle(cx + x * scale, cy + y * scale, 1.55 * scale));
  return toes.join("") + circle(cx, cy + 1.3 * scale, 3.6 * scale);
}

/** A square scrap of paper turned by `angle` radians. */
export function scrap(cx: number, cy: number, scale: number, angle: number): string {
  return polygon(
    cx,
    cy,
    [1, 3, 5, 7].map((corner): Point => {
      const at = angle + (corner * Math.PI) / 4;
      return [Math.cos(at) * 5.6 * scale, Math.sin(at) * 5.6 * scale];
    }),
  );
}
