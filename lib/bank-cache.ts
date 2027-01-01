import { getCache } from "@vercel/functions";
import { bankSnapshot, parseUpstreamBanks, type BankList } from "./banks";

const UPSTREAM_URL = "https://api.vietqr.io/v2/banks";
const CACHE_KEY = "banks:v2";
/** Longer than the weekly refresh, so a few failed runs do not empty the cache. */
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;

export type BankSource = "cache" | "snapshot";

export async function readBanks(): Promise<BankList & { source: BankSource }> {
  try {
    const cached = (await getCache().get(CACHE_KEY)) as BankList | null | undefined;
    if (cached?.banks?.length) return { ...cached, source: "cache" };
  } catch (error) {
    console.error("Reading the bank cache failed", error);
  }
  return { ...bankSnapshot, source: "snapshot" };
}

/** Only writes after the new data passes validation, so a bad response keeps the old list. */
export async function refreshBanks(): Promise<BankList> {
  const response = await fetch(UPSTREAM_URL, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Bank API answered ${response.status}`);
  const list: BankList = {
    updatedAt: new Date().toISOString(),
    banks: parseUpstreamBanks(await response.json()),
  };
  await getCache().set(CACHE_KEY, list, { ttl: CACHE_TTL_SECONDS, tags: ["banks"] });
  return list;
}
