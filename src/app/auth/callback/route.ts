import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase/server";
import { destination } from "@/lib/supabase/config";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const db = await supabase();
  let path = "/login?error=google";
  if (code && db) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) path = destination(request.cookies.get("gadar-intent")?.value);
  }
  const response = NextResponse.redirect(
    new URL(path, process.env.NEXT_PUBLIC_SITE_URL || request.url),
  );
  response.cookies.set("gadar-intent", "", {
    maxAge: 0,
    path: "/auth/callback",
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
