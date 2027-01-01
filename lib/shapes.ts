/** SVG path builders. One module is UNIT wide. */
export const UNIT = 10;

const round = (value: number) => Math.round(value * 100) / 100;

export type Corners = [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];

export function roundedRect(x: number, y: number, size: number, corners: Corners): string {
  const [tl, tr, br, bl] = corners;
  const arc = (r: number, dx: number, dy: number) =>
    r > 0 ? `a${round(r)} ${round(r)} 0 0 1 ${round(dx)} ${round(dy)}` : "";
  return (
    `M${round(x + tl)} ${round(y)}h${round(size - tl - tr)}${arc(tr, tr, tr)}` +
    `v${round(size - tr - br)}${arc(br, -br, br)}` +
    `h${round(-(size - br - bl))}${arc(bl, -bl, -bl)}` +
    `v${round(-(size - bl - tl))}${arc(tl, tl, -tl)}z`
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
