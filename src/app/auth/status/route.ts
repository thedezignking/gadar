import { currentUser } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(
    { signedIn: !!(await currentUser()) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
