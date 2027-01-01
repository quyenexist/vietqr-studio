import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import sharp, { type Sharp } from "sharp";
import { describe, expect, it } from "vitest";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import { createDesign, type Design, type StyleId } from "@/lib/design";
import { renderQr } from "@/lib/render";
import { buildPayload } from "@/lib/vietqr";

prepareZXingModule({
  overrides: {
    wasmBinary: new Uint8Array(readFileSync("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm"))
      .buffer as ArrayBuffer,
  },
});

export const toPng = (svg: string, width = 900): Buffer =>
  Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng());

/** Same six conditions as the in-browser check in lib/scan.worker.ts. */
export const CONDITIONS: Record<string, (png: Buffer) => Promise<Sharp> | Sharp> = {
  original: (png) => sharp(png),
  small: (png) => sharp(png).resize(220),
  blur: (png) => sharp(png).resize(400).blur(2),
  rotated: (png) => sharp(png).resize(500).rotate(12, { background: "#888" }),
  jpeg: async (png) => sharp(await sharp(png).resize(360).jpeg({ quality: 30 }).toBuffer()),
  dim: (png) => sharp(png).resize(400).linear(0.45, 20),
};

export async function scanAll(png: Buffer, payload: string): Promise<string[]> {
  const passed: string[] = [];
  for (const [name, apply] of Object.entries(CONDITIONS)) {
    const { data, info } = await (await apply(png))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const results = await readBarcodes(
      { data: new Uint8ClampedArray(data), width: info.width, height: info.height, colorSpace: "srgb" },
      { formats: ["QRCode"], tryHarder: true, tryInvert: false },
    );
    if (results.some((result) => result.text === payload)) passed.push(name);
  }
  return passed;
}

export const shortPayload = buildPayload({ bin: "970436", account: "0123456789" });
export const longPayload = buildPayload({
  bin: "970403",
  account: "1234567890123456789",
  amount: 150_000_000,
  note: "Chuyen tien mung nam moi",
});

export const testLogo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="100" height="100"><rect width="10" height="10" fill="#c2410c"/></svg>',
)}`;

export const scanDesign = (payload: string, design: Design) =>
  scanAll(toPng(renderQr(payload, design).svg), payload);

/** Called from several files so Vitest can spread the slow scans over workers. */
export function testStyles(styles: readonly StyleId[]): void {
  describe.each(styles)("style %s", (style) => {
    it.each([
      ["short", shortPayload],
      ["long", longPayload],
    ])("scans under every condition (%s payload)", async (_, payload) => {
      expect(await scanDesign(payload, createDesign(style))).toEqual(Object.keys(CONDITIONS));
    });
  });
}
