import { describe, expect, it } from "vitest";
import { createDesign } from "@/lib/design";
import {
  keysAlong,
  keysInArea,
  paintKeys,
  paintLayer,
  paintSelection,
  selectAt,
  selectionColor,
  selectionOutline,
  toQrPoint,
} from "@/lib/regions";
import { renderQr } from "@/lib/render";
import { CONDITIONS, scanDesign, shortPayload, testLogo } from "./scan-helpers";

const caption = { name: "A", account: "", bank: "", amount: "" };
const heart = renderQr(shortPayload, createDesign("heart"), caption);
const at = (x: number, y: number, rendered = heart) => ({ x: rendered.margin + x * 10, y: rendered.margin + y * 10 });
const layerAt = (x: number, y: number, rendered = heart) => selectAt(at(x, y, rendered), rendered)?.layer;

describe("selectAt", () => {
  it("finds every layer", () => {
    const { size, smallEyes } = heart.qr;
    expect(selectAt(at(0.5, 3), heart)).toEqual({ layer: "eyeFrame", keys: ["eyeFrame:0"], whole: true });
    expect(selectAt(at(size - 3.5, 3.5), heart)).toEqual({ layer: "eyeBall", keys: ["eyeBall:1"], whole: true });
    expect(layerAt(smallEyes[0][0] + 2.5, smallEyes[0][1] + 2.5)).toBe("smallEye");
    expect(layerAt(15, 15)).toBe("dots");
    expect(layerAt(-2, -2)).toBe("background");
    expect(selectAt({ x: 100, y: heart.height - 10 }, heart)?.layer).toBe("caption");
    expect(selectAt({ x: -1, y: 0 }, heart)).toBeNull();
  });

  it("finds the logo and the decorative ring", () => {
    const logo = renderQr(shortPayload, { ...createDesign("fluid"), logo: testLogo });
    expect(layerAt(logo.qr.size / 2, logo.qr.size / 2, logo)).toBe("image");
    const round = renderQr(shortPayload, createDesign("round"));
    expect(layerAt(round.qr.size / 2, -5, round)).toBe("decoration");
    expect(selectAt({ x: 2, y: 2 }, round)?.layer).toBe("background");
  });
});

describe("toQrPoint", () => {
  it("undoes the position, size and rotation on a photo", () => {
    const placement = { x: 0.25, y: 0.5, size: 0.5, rotation: 90, plate: true };
    const photo = { width: 2000, height: 1000 };
    const center = toQrPoint({ x: 0.25, y: 0.5 }, heart, photo, placement);
    expect(center.x).toBeCloseTo(heart.width / 2);
    expect(center.y).toBeCloseTo(heart.height / 2);
    // Turned by 90°, the code's right edge points down on the photo.
    const edge = toQrPoint({ x: 0.25, y: 0.75 }, heart, photo, placement);
    expect(edge.x).toBeCloseTo(heart.width);
    expect(edge.y).toBeCloseTo(heart.height / 2);
  });
});

describe("painting", () => {
  it("collects dark parts only, from an area or a brush stroke", () => {
    const keys = keysInArea(at(-1, -1), at(12, 12), heart);
    expect(keys).toContain("eyeBall:0");
    expect(keys).not.toContain("eyeBall:1");
    for (const key of keys.filter((name) => name.startsWith("dots:"))) {
      const [x, y] = key.slice(5).split(",").map(Number);
      expect(heart.qr.isDark(x, y)).toBe(true);
    }
    expect(keysAlong(at(10, 20), at(20, 20), 1, heart).length).toBeGreaterThan(5);
  });

  it("colours one part, then the whole layer", () => {
    const one = paintKeys(createDesign("heart"), ["eyeFrame:1"], "#123456");
    expect(renderQr(shortPayload, one).svg.match(/#123456/g)).toHaveLength(1);
    expect(selectionColor(one, { layer: "eyeFrame", keys: ["eyeFrame:1"], whole: false })).toBe("#123456");
    const all = paintLayer(one, "eyeFrame", "#654321");
    expect(all.overrides).toEqual({});
    expect(all.colors.eyeFrame).toBe("#654321");
    expect(paintKeys(one, ["eyeFrame:1"], null).overrides).toEqual({});
  });

  it("outlines every kind of selection without broken numbers", () => {
    for (const layer of ["eyeFrame", "eyeBall", "smallEye", "dots", "background", "caption", "image", "decoration"] as const) {
      expect(selectionOutline({ layer, keys: [], whole: true }, heart)).not.toMatch(/NaN|undefined/);
    }
    expect(selectionOutline({ layer: "smallEye", keys: ["smallEye:99"], whole: false }, heart)).toBe("");
  });

  it.each(["gradient", "doodle"] as const)("keeps %s readable after colouring an area", async (style) => {
    const design = createDesign(style);
    const keys = keysInArea(at(0, 0), at(20, 20), renderQr(shortPayload, design));
    const painted = paintSelection(design, { layer: "area", keys, whole: false }, "#9c2c10");
    expect(renderQr(shortPayload, painted).svg).toContain("#9c2c10");
    expect(await scanDesign(shortPayload, painted)).toEqual(Object.keys(CONDITIONS));
  });
});
