import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as getBanks } from "@/app/api/banks/route";
import { GET as refresh } from "@/app/api/cron/refresh-banks/route";
import { existsSync } from "node:fs";
import { bankLogo, bankNameByBin, bankSnapshot, filterBanks, parseUpstreamBanks } from "@/lib/banks";

const upstream = (count: number) => ({
  code: "00",
  data: Array.from({ length: count }, (_, i) => ({
    code: `B${i}`,
    bin: String(970400 + i),
    shortName: `Bank ${i}`,
    name: `Ngân hàng ${i}`,
    transferSupported: i === 0 ? 0 : 1,
  })),
});
const cronRequest = (secret: string) =>
  new Request("http://localhost/api/cron/refresh-banks", {
    headers: { authorization: `Bearer ${secret}` },
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("bank list", () => {
  it("ships a valid snapshot", () => {
    expect(bankSnapshot.banks.length).toBeGreaterThan(30);
    expect(new Set(bankSnapshot.banks.map((bank) => bank.code)).size).toBe(bankSnapshot.banks.length);
    expect(bankSnapshot.banks.every((bank) => /^\d{6}$/.test(bank.bin))).toBe(true);
    expect(bankNameByBin(bankSnapshot.banks, "970436")).toBe("Vietcombank");
  });

  it("keeps only banks that support transfers and rejects broken responses", () => {
    expect(parseUpstreamBanks(upstream(41))).toHaveLength(40);
    expect(() => parseUpstreamBanks(upstream(5))).toThrow();
    expect(() => parseUpstreamBanks(null)).toThrow();
  });
});

describe("bank picker", () => {
  const search = (query: string) => filterBanks(bankSnapshot.banks, query).map((bank) => bank.shortName);

  it("has a bundled logo for every bank in the snapshot", () => {
    for (const bank of bankSnapshot.banks) expect(existsSync(`public${bankLogo(bank)}`), bank.code).toBe(true);
    expect(bankLogo({ ...bankSnapshot.banks[0], code: "NEW", logo: "https://cdn.vietqr.io/new.png" })).toBe(
      "https://cdn.vietqr.io/new.png",
    );
  });

  it("searches without accents, by name, code and BIN", () => {
    expect(search("ngoai thuong")).toContain("Vietcombank");
    expect(search("Ngoại Thương")).toContain("Vietcombank");
    expect(search("970436")).toEqual(["Vietcombank"]);
    expect(search("mb")[0]).toMatch(/^MB/);
    expect(search("dong a xyz")).toEqual([]);
    expect(search("  ")).toHaveLength(bankSnapshot.banks.length);
  });
});

describe("bank API", () => {
  it("rejects cron calls without the secret", async () => {
    expect((await refresh(cronRequest("undefined"))).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "right");
    expect((await refresh(cronRequest("wrong"))).status).toBe(401);
  });

  it("serves the snapshot, then the cache, and survives a failed refresh", async () => {
    vi.stubEnv("CRON_SECRET", "right");
    expect(await (await getBanks()).json()).toMatchObject({ source: "snapshot" });

    vi.stubGlobal("fetch", async () => Response.json(upstream(41)));
    expect((await refresh(cronRequest("right"))).status).toBe(200);
    expect(await (await getBanks()).json()).toMatchObject({ source: "cache", total: 40 });

    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.stubGlobal("fetch", async () => new Response("down", { status: 500 }));
    expect((await refresh(cronRequest("right"))).status).toBe(502);
    expect(await (await getBanks()).json()).toMatchObject({ source: "cache", total: 40 });
  });
});
