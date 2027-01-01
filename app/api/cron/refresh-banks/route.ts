import { refreshBanks } from "@/lib/bank-cache";

export const dynamic = "force-dynamic";

/** Called weekly by Vercel Cron, which sends CRON_SECRET as a bearer token. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { updatedAt, banks } = await refreshBanks();
    return Response.json({ updatedAt, total: banks.length });
  } catch (error) {
    console.error("Refreshing the bank list failed", error);
    return Response.json({ error: "Refresh failed" }, { status: 502 });
  }
}
