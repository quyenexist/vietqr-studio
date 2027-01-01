import snapshot from "@/data/banks.json";

export interface Bank {
  code: string;
  bin: string;
  shortName: string;
  name: string;
  /** Logo on the VietQR CDN; empty when unknown. */
  logo: string;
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

const bundledCodes = new Set(bankSnapshot.banks.filter(({ logo }) => logo).map(({ code }) => code));

/** Uses the copy on our own origin; only banks newer than the snapshot load from the CDN. */
export const bankLogo = ({ code, logo }: Bank) => (bundledCodes.has(code) ? `/banks/${code}.webp` : logo);

const toSearchText = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** Every word must match; names that start with the query come first. */
export function filterBanks(banks: Bank[], query: string): Bank[] {
  const words = toSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return banks;
  const isPrefix = (bank: Bank) =>
    [bank.shortName, bank.code].some((name) => toSearchText(name).startsWith(words.join(" ")));
  const matches = banks.filter((bank) => {
    const text = toSearchText(`${bank.shortName} ${bank.code} ${bank.name} ${bank.bin}`);
    return words.every((word) => text.includes(word));
  });
  return [...matches.filter(isPrefix), ...matches.filter((bank) => !isPrefix(bank))];
}

const LOGO_ORIGIN = "https://cdn.vietqr.io/";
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
    const logo = [item.roundLogo, item.logo].find(
      (url): url is string => typeof url === "string" && url.startsWith(LOGO_ORIGIN),
    );
    return [{ code, bin, shortName, name, logo: logo ?? "" }];
  });

  if (banks.length < MIN_EXPECTED_BANKS) {
    throw new Error(`Bank API returned only ${banks.length} usable banks`);
  }
  return banks;
}
