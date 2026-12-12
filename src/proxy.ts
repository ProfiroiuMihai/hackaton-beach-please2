import { NextResponse, type NextRequest } from "next/server";

// The phone app (mobile/, React Native) has no browser cookie. It sends the participant id in a
// header, and here that becomes the same cookie the web app uses, so /api/mobile can call the web
// app's server actions unchanged. Runs only for /api/mobile/*; the web pages never pass through here.
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, x-fq-participant",
};

export function proxy(request: NextRequest) {
  if (request.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: CORS });
  const headers = new Headers(request.headers);
  const id = request.headers.get("x-fq-participant");
  if (id && ID.test(id)) headers.set("cookie", `fq_participant=${id}`);
  else headers.delete("cookie");
  const res = NextResponse.next({ request: { headers } });
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/mobile/:path*" };
