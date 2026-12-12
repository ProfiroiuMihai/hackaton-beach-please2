import { getBrand, getLeaderboard, getTotals, getVariants } from "@/lib/data";

export const dynamic = "force-dynamic";

// Polled every few seconds by the phone app and the dashboard.
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("brand");
  const brand = slug ? await getBrand(slug) : null;
  const [leaderboard, totals, variants] = await Promise.all([
    getLeaderboard(10),
    getTotals(brand?.id),
    getVariants(brand?.id),
  ]);
  return Response.json(
    {
      leaderboard,
      totals,
      variants: variants.map((v) => ({ id: v.id, label: v.label, likes: v.likes, views: v.views, avgWatch: v.avgWatch, score: v.score })),
      at: Date.now(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
