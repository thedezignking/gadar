import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { config as settings } from "@/lib/supabase/config";
export async function proxy(request: NextRequest) {
  const env = settings();
  if (!env || !request.cookies.getAll().some((c) => c.name.startsWith("sb-")))
    return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items)
          response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {}))
          response.headers.set(key, value);
      },
    },
  });
  await client.auth.getClaims();
  return response;
}
export const config = {
  matcher: [
    "/",
    "/events/:slug",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/dashboard/:path*",
    "/onboarding",
    "/check-in/:path*",
  ],
};
