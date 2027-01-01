import { expect, it } from "vitest";
import { TEXTS } from "@/lib/i18n";

it("leaves no Vietnamese in the English texts and no text empty", () => {
  const collect = (value: unknown): string[] =>
    typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(collect) : [];
  for (const text of collect(TEXTS.en)) {
    expect(text).not.toMatch(/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i);
  }
  expect(Object.values(TEXTS).flatMap(collect)).not.toContain("");
  expect(Object.keys(TEXTS.en.swatches)).toEqual(Object.keys(TEXTS.vi.swatches));
});
