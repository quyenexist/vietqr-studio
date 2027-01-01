import { describe, expect, it } from "vitest";
import { buildPayload, crc16, parsePayload, toPlainNote } from "@/lib/vietqr";

describe("crc16", () => {
  it("matches the CCITT-FALSE check value", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
});

describe("buildPayload", () => {
  it("builds a code with bank and account only", () => {
    const payload = buildPayload({ bin: "970436", account: "0123456789" });
    expect(payload).toMatch(
      /^00020101021138540010A00000072701240006970436011001234567890208QRIBFTTA53037045802VN6304[0-9A-F]{4}$/,
    );
  });

  it("round-trips amount and note", () => {
    const payload = buildPayload({
      bin: "970436",
      account: "0123456789",
      amount: 150000,
      note: "Mừng năm mới",
    });
    expect(payload).toHaveLength(121);
    expect(parsePayload(payload)).toEqual({
      ok: true,
      info: { bin: "970436", account: "0123456789", amount: 150000, note: "Mung nam moi" },
    });
  });

  it.each([
    { bin: "97043", account: "1" },
    { bin: "970436", account: "" },
    { bin: "970436", account: "12 34" },
    { bin: "970436", account: "1".repeat(20) },
    { bin: "970436", account: "1", amount: 1.5 },
    { bin: "970436", account: "1", amount: 1e13 },
  ])("rejects invalid input %o", (info) => {
    expect(() => buildPayload(info)).toThrow(RangeError);
  });
});

describe("toPlainNote", () => {
  it("removes accents, including đ, and unsafe characters", () => {
    expect(toPlainNote("Đặng trả tiền 🍜 phở & bún")).toBe("Dang tra tien pho bun");
  });

  it("handles decomposed input and the length limit", () => {
    expect(toPlainNote("tiền nhà".normalize("NFD"))).toBe("tien nha");
    expect(toPlainNote("a".repeat(60))).toHaveLength(25);
  });
});

describe("parsePayload", () => {
  const valid = buildPayload({ bin: "970436", account: "0123456789" });

  it("flags a changed account as a checksum error", () => {
    expect(parsePayload(valid.replace("0123456789", "0123456780"))).toEqual({
      ok: false,
      code: "CRC_INVALID",
    });
  });

  it.each(["", "https://example.com", "WIFI:S:home;;"])("rejects %o", (text) => {
    expect(parsePayload(text)).toEqual({ ok: false, code: "NOT_VIETQR" });
  });
});
