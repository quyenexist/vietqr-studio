import snapshot from "@/data/banks.json";

export interface Bank {
  code: string;
  bin: string;
  shortName: string;
  name: string;
}

export interface BankList {
  updatedAt: string;
  banks: Bank[];
}

/** Bundled copy, so the app works even when the cache or the API is unavailable. */
export const bankSnapshot: BankList = snapshot;

/** Some wallets share one BIN, so a BIN can map to several names. */
export function bankNameByBin(banks: Bank[], bin: string): string | undefined {
  const names = banks.filter((bank) => bank.bin === bin).map((bank) => bank.shortName);
  return names.length > 0 ? names.join(" / ") : undefined;
}

const MIN_EXPECTED_BANKS = 30;

/** Turns the api.vietqr.io response into our list; throws when it looks wrong. */
export function parseUpstreamBanks(response: unknown): Bank[] {
  const data = (response as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) throw new Error("Bank API response has no data array");

  const banks = data.flatMap((item: Record<string, unknown> | null): Bank[] => {
    if (item?.transferSupported !== 1) return [];
    const { code, bin, shortName, name } = item;
    if (
      typeof code !== "string" ||
      typeof bin !== "string" ||
      typeof shortName !== "string" ||
      typeof name !== "string" ||
      !/^\d{6}$/.test(bin)
    ) {
      return [];
    }
    return [{ code, bin, shortName, name }];
  });

  if (banks.length < MIN_EXPECTED_BANKS) {
    throw new Error(`Bank API returned only ${banks.length} usable banks`);
  }
  return banks;
}
