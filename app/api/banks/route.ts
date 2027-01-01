import { readBanks } from "@/lib/bank-cache";

export const dynamic = "force-dynamic";

export async function GET() {
  const { source, updatedAt, banks } = await readBanks();
  return Response.json(
    { source, updatedAt, total: banks.length, banks },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        // The CDN absorbs traffic; the list changes weekly at most.
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
