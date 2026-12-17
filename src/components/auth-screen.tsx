import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { config, destination } from "@/lib/supabase/config";
import { AuthForm, type Mode } from "./auth-form";

export type Params = Promise<Record<string, string | undefined>>;
export default async function AuthScreen({
  mode,
  searchParams,
}: {
  mode: Mode;
  searchParams: Params;
}) {
  const p = await searchParams;
  const next = destination(p.next);
  if ((mode === "login" || mode === "signup") && (await currentUser()))
    redirect(next);
  const email =
    mode === "reset"
      ? (await cookies()).get("gadar-recovery")?.value || ""
      : "";
  const notice =
    p.error === "google"
      ? "Google sign-in didn’t finish. Please try again."
      : p.reset === "1"
        ? "Password updated. Log in with your new password."
        : p.signedout === "1"
          ? "You’ve signed out."
          : "";
  return (
    <AuthForm
      mode={mode}
      next={next}
      initialEmail={email}
      notice={notice}
      connected={!!config()}
      google={
        !!config() &&
        !!process.env.NEXT_PUBLIC_SITE_URL &&
        process.env.GOOGLE_AUTH_ENABLED === "true"
      }
    />
  );
}
