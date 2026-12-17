"use server";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase/server";
import { destination } from "@/lib/supabase/config";
import { recoveryProof, validRecoveryProof } from "@/lib/recovery-proof";
import { cookies } from "next/headers";

export async function authenticate(
  _: {
    error?: string;
    verify?: boolean;
    email?: string;
    passwordStep?: boolean;
    sentAt?: number;
  },
  form: FormData,
): Promise<{
  error?: string;
  verify?: boolean;
  email?: string;
  passwordStep?: boolean;
  sentAt?: number;
}> {
  const db = await supabase();
  if (!db)
    return {
      error:
        "Organizer sign-in isn’t connected yet. You can still browse events.",
    };
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const otp = String(form.get("otp") || "").trim();
  const mode = form.get("mode");
  const next = destination(form.get("next"));
  const failure = {
    error: "Couldn’t reach the sign-in service. Please try again.",
    email,
    verify: mode === "verify" || mode === "resend",
    passwordStep: mode === "reset",
  };
  let target = next;
  try {
    if (mode === "google") {
      const origin = process.env.NEXT_PUBLIC_SITE_URL;
      if (!origin || process.env.GOOGLE_AUTH_ENABLED !== "true")
        return {
          error: "Google sign-in isn’t connected yet. Use your email instead.",
        };
      const jar = await cookies();
      jar.set("gadar-intent", next, {
        httpOnly: true,
        sameSite: "lax",
        path: "/auth/callback",
        maxAge: 600,
        secure: origin.startsWith("https:"),
      });
      const { data, error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL("/auth/callback", origin).href },
      });
      if (error) return failure;
      target = data.url;
    } else {
      if (!/^\S+@\S+\.\S+$/.test(email))
        return { ...failure, error: "Enter a valid email address." };
      if (
        (mode === "verify" || mode === "recovery-verify") &&
        !/^[0-9]{6}$/.test(otp)
      )
        return { ...failure, error: "Enter the 6-digit code from your email." };
      if ((mode === "signup" || mode === "reset") && password.length < 8)
        return { ...failure, error: "Use at least 8 characters." };
      if (mode === "signup") {
        const { data, error } = await db.auth.signUp({ email, password });
        if (error)
          return {
            email,
            error:
              error.code === "weak_password"
                ? "Choose a stronger password."
                : "Couldn’t create an account. Try logging in or requesting another code.",
          };
        if (!data.session) return { email, verify: true, sentAt: Date.now() };
      } else if (mode === "verify") {
        const { error } = await db.auth.verifyOtp({
          type: "email",
          email,
          token: otp,
        });
        if (error)
          return {
            email,
            verify: true,
            error: "That code is invalid or expired. Request a new code.",
          };
      } else if (mode === "resend") {
        const { error } = await db.auth.resend({ type: "signup", email });
        return {
          email,
          verify: true,
          sentAt: error ? undefined : Date.now(),
          error: error
            ? "Please wait before requesting another code."
            : undefined,
        };
      } else if (mode === "forgot" || mode === "recovery-resend") {
        const { error } = await db.auth.resetPasswordForEmail(email);
        if (error && error.status === 429)
          return {
            email,
            error: "Please wait before requesting another code.",
          };
        if (error && (!error.status || error.status >= 500)) return failure;
        if (mode === "recovery-resend")
          return { email, sentAt: Date.now(), passwordStep: false };
        const jar = await cookies();
        jar.delete("gadar-recovery-proof");
        jar.set("gadar-recovery", email, {
          httpOnly: true,
          sameSite: "lax",
          path: "/reset-password",
          maxAge: 900,
          secure: process.env.NODE_ENV === "production",
        });
        target = "/reset-password";
      } else if (mode === "recovery-verify") {
        const { data, error } = await db.auth.verifyOtp({
          type: "recovery",
          email,
          token: otp,
        });
        if (error || !data.session)
          return {
            email,
            error: "That code is invalid or expired. Try again or resend it.",
          };
        const jar = await cookies();
        jar.set(
          "gadar-recovery-proof",
          recoveryProof(data.session.access_token),
          {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 600,
            secure: process.env.NODE_ENV === "production",
          },
        );
        return { email, passwordStep: true };
      } else if (mode === "reset") {
        const jar = await cookies();
        const {
          data: { session },
        } = await db.auth.getSession();
        const {
          data: { user },
        } = await db.auth.getUser();
        if (
          !session ||
          !user ||
          !validRecoveryProof(
            jar.get("gadar-recovery-proof")?.value,
            session.access_token,
          )
        )
          return {
            email,
            passwordStep: false,
            error: "Verify a new code before changing your password.",
          };
        if (password !== form.get("confirm"))
          return {
            email,
            passwordStep: true,
            error: "Your passwords don’t match.",
          };
        const updated = await db.auth.updateUser({ password });
        if (updated.error)
          return {
            email,
            passwordStep: true,
            error: "Choose a different password and try again.",
          };
        jar.delete("gadar-recovery-proof");
        jar.set("gadar-recovery", "", { path: "/reset-password", maxAge: 0 });
        await db.auth.signOut({ scope: "global" });
        target = "/login?reset=1";
      } else if (mode === "login") {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error?.code === "email_not_confirmed")
          return {
            email,
            verify: true,
            error: "Verify your email to continue.",
          };
        if (error)
          return {
            email,
            error:
              error.status === 429
                ? "Too many attempts. Try again later."
                : "Check your email and password and try again.",
          };
      } else return failure;
    }
  } catch {
    return failure;
  }
  redirect(target);
}

export async function signOut() {
  const db = await supabase();
  if (db) {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) redirect("/dashboard?error=logout");
  }
  redirect("/login?signedout=1");
}
