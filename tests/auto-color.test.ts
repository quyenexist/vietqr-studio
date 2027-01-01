import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { applyAutoColor, contrastColor, needsPlate, photoBackdrop, throughPlate, type Pixels } from "@/lib/auto-color";
import { createDesign, hasLowContrast } from "@/lib/design";
import { paintLayer } from "@/lib/regions";
import { renderQr } from "@/lib/render";
import { CONDITIONS, longPayload, scanAll, toPng } from "./scan-helpers";

const SIDE = 200;
const center = { x: 0.5, y: 0.5, size: 1, rotation: 0 };

function createPhoto(color: (x: number, y: number) => [number, number, number]): Pixels {
  const data = new Uint8ClampedArray(SIDE * SIDE * 4);
  for (let i = 0; i < SIDE * SIDE; i++) data.set([...color((i % SIDE) / SIDE, Math.floor(i / SIDE) / SIDE), 255], i * 4);
  return { data, width: SIDE, height: SIDE };
}

const colorful = createPhoto((x, y) => [255 - 110 * y, 150 + 90 * x, 130 + 120 * y]);
const night = createPhoto((x) => (x < 0.5 ? [20, 24, 60] : [250, 220, 120]));
const design = { ...createDesign("dots"), transparent: true, autoColor: true };
const geometry = renderQr(longPayload, design);

async function scanOnPhoto(photo: Pixels, svg: string): Promise<string[]> {
  const background = await sharp(Buffer.from(photo.data as Uint8ClampedArray), {
    raw: { width: SIDE, height: SIDE, channels: 4 },
  })
    .resize(900, 900)
    .png()
    .toBuffer();
  return scanAll(await sharp(background).composite([{ input: toPng(svg) }]).png().toBuffer(), longPayload);
}

describe("contrastColor", () => {
  it("is always dark and keeps the hue", () => {
    for (const color of [[255, 255, 255], [250, 200, 80], [120, 190, 240], [200, 90, 90]] as const) {
      const dots = contrastColor([...color]);
      expect(hasLowContrast({ ...design, colors: { ...design.colors, dots } })).toBe(false);
    }
    const [red, green, blue] = [1, 3, 5].map((at) => parseInt(contrastColor([120, 190, 240]).slice(at, at + 2), 16));
    expect(blue).toBeGreaterThan(green);
    expect(green).toBeGreaterThan(red);
  });
});

describe("applyAutoColor", () => {
  it("follows the photo part by part and stays readable", async () => {
    const backdrop = photoBackdrop(colorful, center, geometry);
    expect(needsPlate(backdrop, geometry)).toBe(false);
    const adapted = applyAutoColor(design, backdrop, geometry);
    expect(new Set(Object.values(adapted.overrides)).size).toBeGreaterThan(5);
    expect(adapted.overrides["eyeFrame:0"]).not.toBe(adapted.overrides["eyeFrame:1"]);
    expect(await scanOnPhoto(colorful, renderQr(longPayload, adapted).svg)).toEqual(Object.keys(CONDITIONS));
  });

  it("asks for a plate on dark photos, which makes them light enough", () => {
    const backdrop = photoBackdrop(night, center, geometry);
    expect(needsPlate(backdrop, geometry)).toBe(true);
    expect(needsPlate(throughPlate(backdrop, design.colors.background, 0.82), geometry)).toBe(false);
  });

  it("turns with the code", () => {
    const [x, y] = [geometry.width / 2, 10];
    expect(photoBackdrop(night, { ...center, rotation: 90 }, geometry)(x, y)).toEqual([250, 220, 120]);
    expect(photoBackdrop(night, { ...center, rotation: -90 }, geometry)(x, y)).toEqual([20, 24, 60]);
  });

  it("keeps hand-painted parts, and ends when a whole layer is painted", () => {
    const painted = { ...design, overrides: { "eyeBall:0": "#123456" } };
    expect(applyAutoColor(painted, () => [255, 255, 255], geometry).overrides["eyeBall:0"]).toBe("#123456");
    expect(paintLayer(design, "dots", "#123456").autoColor).toBe(false);
    expect(paintLayer(design, "background", "#ffffff").autoColor).toBe(true);
  });
});
