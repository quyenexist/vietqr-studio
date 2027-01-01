import { describe, expect, it } from "vitest";
import { createDesign, hasLowContrast, PALETTES, STYLE_IDS } from "@/lib/design";
import { createMatrix } from "@/lib/qr";
import { renderQr } from "@/lib/render";
import { CONDITIONS, longPayload as long, scanDesign as scan, shortPayload as short, testLogo } from "./scan-helpers";

describe("design", () => {
  it("finds the alignment patterns", () => {
    for (const text of [short, long, long + long]) {
      const qr = createMatrix(text, "H");
      for (const [x, y] of qr.smallEyes) {
        expect([0, 1, 2, 3, 4].map((i) => qr.isDark(x + i, y))).toEqual(Array(5).fill(true));
        expect([0, 1, 2, 3, 4].map((i) => qr.isDark(x + i, y + 2))).toEqual([true, false, true, false, true]);
      }
      expect(qr.smallEyes.length).toBeGreaterThan(0);
    }
  });

  it("warns about low contrast but not for built-in colours", () => {
    const design = createDesign("heart");
    for (const style of STYLE_IDS) expect(hasLowContrast(createDesign(style))).toBe(false);
    for (const { colors } of PALETTES) expect(hasLowContrast({ ...design, colors })).toBe(false);
    expect(hasLowContrast({ ...design, colors: { ...design.colors, dots: "#ffd0dd" } })).toBe(true);
    const inverted = { ...design.colors, background: "#000000", dots: "#ffffff" };
    expect(hasLowContrast({ ...design, colors: inverted })).toBe(true);
  });

  it("does not read a code whose logo is too big or whose colours are inverted", async () => {
    expect(await scan(long, { ...createDesign("fluid"), logo: testLogo, logoSize: 0.6 })).toEqual([]);
    const inverted = createDesign("round");
    inverted.colors = { ...PALETTES[5].colors, background: "#111111", dots: "#ffffff", eyeFrame: "#ffffff", eyeBall: "#ffffff", smallEye: "#ffffff" };
    expect(await scan(short, inverted)).toEqual([]);
  });

  it("keeps the default logo size readable and ignores a logo on halftone", async () => {
    const design = { ...createDesign("fluid"), logo: testLogo };
    expect(await scan(long, design)).toEqual(Object.keys(CONDITIONS));
    expect(renderQr(short, { ...design, style: "halftone" }).logoModules).toBe(0);
  });

  it("escapes caption text and leaves transparent codes without a background", () => {
    const caption = { name: '<b>"A&B"', account: "", bank: "", amount: "" };
    const { svg, height, width } = renderQr(short, { ...createDesign("heart"), transparent: true }, caption);
    expect(svg).not.toContain("<b>");
    expect(svg).not.toContain("<rect");
    expect(height).toBeGreaterThan(width);
  });
});
