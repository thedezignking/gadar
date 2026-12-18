import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import "@/app/events/[slug]/event.css";
import "@/components/editor/editor.css";
export const metadata = {
  title: "Helper check-in · Gadar",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser("/check-in");
  return (
    <div className="discover">
      <header className="topbar">
        <div className="wrap">
          <Link className="brand" href="/check-in">
            Gadar
          </Link>
          <span>Event check-in</span>
          <form action={signOut}>
            <Button variant="secondary" type="submit">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="wrap py-8 max-w-4xl">{children}</main>
    </div>
  );
}
