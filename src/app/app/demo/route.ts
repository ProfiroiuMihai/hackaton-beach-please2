import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { DEMO_ID, ensureDemoAccount } from "@/lib/demo-account";
import { setParticipantCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

// /app/demo logs you in as Alex: a crew of five, dares done alone and with the crew, points.
// ?next=/app/quests/crew (or any /app page) picks where it opens; the profile by default.
export async function GET(request: NextRequest) {
  await ensureDemoAccount();
  await setParticipantCookie(DEMO_ID);
  const next = request.nextUrl.searchParams.get("next");
  redirect(next?.startsWith("/app/") ? next : "/app/me");
}
