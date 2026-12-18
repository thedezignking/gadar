"use client";
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { EyeIcon, EyeSlashIcon, GoogleLogoIcon } from "@phosphor-icons/react";
import { authenticate } from "@/app/auth/actions";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { CodeInput } from "./code-input";

const copy = {
  login: ["Welcome back", "Log in to manage your events.", "Log in"],
  signup: [
    "Create your account",
    "Start organizing events on Gadar.",
    "Create account",
  ],
  verify: [
    "Check your email",
    "Enter the verification code sent to your email.",
    "Verify email",
  ],
  forgot: [
    "Forgot your password?",
    "Enter your email to request a password reset code.",
    "Send reset code",
  ],
  reset: [
    "Reset your password",
    "Choose a new password to secure your account.",
    "Update password",
  ],
};
export type Mode = Exclude<keyof typeof copy, "verify">;

function Password({
  label,
  name,
  login = false,
}: {
  label: string;
  name: string;
  login?: boolean;
}) {
  const [visible, toggle] = useState(false);
  const Icon = visible ? EyeSlashIcon : EyeIcon;
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <Input
          className="pr-14"
          type={visible ? "text" : "password"}
          id={name}
          name={name}
          required
          minLength={login ? undefined : 8}
          autoComplete={login ? "current-password" : "new-password"}
          placeholder={login ? "Enter your password" : "At least 8 characters"}
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
          className="absolute right-0 top-0 grid size-12 place-items-center"
        >
          <Icon size={21} />
        </button>
      </div>
    </div>
  );
}

export function AuthForm({
  mode,
  next,
  initialEmail,
  notice,
  connected,
  google,
  recoveryReady = false,
}: {
  mode: Mode;
  next: string;
  initialEmail: string;
  notice: string;
  connected: boolean;
  google: boolean;
  recoveryReady?: boolean;
}) {
  const [state, action, busy] = useActionState(
    authenticate,
    {} as {
      error?: string;
      verify?: boolean;
      email?: string;
      passwordStep?: boolean;
      sentAt?: number;
    },
  );
  const [editingEmail, setEditingEmail] = useState(false);
  const [startedAt] = useState(() => (mode === "reset" ? Date.now() : 0));
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(
    0,
    Math.ceil(((state.sentAt || startedAt) + 60_000 - now) / 1000),
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const step = editingEmail
    ? mode
    : state.verify
      ? "verify"
      : mode === "reset" && !(state.passwordStep ?? recoveryReady)
        ? "recovery-verify"
        : mode;
  const verifying = step === "verify" || step === "recovery-verify";
  const email = state.email || initialEmail;
  const [heading, hint, cta] =
    step === "recovery-verify"
      ? ["Check your email", "", "Verify code"]
      : next.startsWith("/check-in") && (step === "login" || step === "signup")
        ? [
            step === "login" ? "Sign in for check-in" : "Create your account",
            "Use the email address the event owner invited.",
            step === "login" ? "Log in" : "Create account",
          ]
        : copy[step];
  const basic = step === "login" || step === "signup";
  const query =
    next === "/dashboard" ? "" : "?next=" + encodeURIComponent(next);
  return (
    <>
      <form action={action} id="google-auth" hidden>
        <input type="hidden" name="mode" value="google" />
        <input type="hidden" name="next" value={next} />
      </form>
      <form
        action={action}
        className={`auth-form ${basic ? "" : "auth-focused"}`}
        onSubmit={() => setEditingEmail(false)}
      >
        <input type="hidden" name="next" value={next} />
        <div className="auth-back-slot">
          {!basic && (
            <Link className="auth-back" href={"/login" + query}>
              ← Back to login
            </Link>
          )}
        </div>
        <div>
          <h1 tabIndex={-1}>{heading}</h1>
          {verifying ? (
            <p>
              Enter the code sent to <strong>{email}</strong>.
            </p>
          ) : (
            <p>{hint}</p>
          )}
          {verifying &&
            (step === "verify" ? (
              <button
                className="auth-change"
                type="button"
                onClick={() => setEditingEmail(true)}
              >
                Change email
              </button>
            ) : (
              <Link className="auth-change" href="/forgot-password">
                Change email
              </Link>
            ))}
        </div>
        {notice && !state.error && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {basic && (
          <>
            <Button
              className="google"
              type="submit"
              form="google-auth"
              formNoValidate
              variant="secondary"
              disabled={busy || !google}
            >
              <GoogleLogoIcon weight="bold" aria-hidden />
              Continue with Google
            </Button>
            <div className="line">or</div>
          </>
        )}
        {verifying || step === "reset" ? (
          <input type="hidden" name="email" value={email} />
        ) : (
          <label>
            Email address
            <Input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              defaultValue={email}
            />
          </label>
        )}
        {verifying && <CodeInput />}
        {(basic || step === "reset") && (
          <Password
            label={step === "reset" ? "New password" : "Password"}
            name="password"
            login={step === "login"}
          />
        )}
        {step === "reset" && (
          <Password label="Confirm new password" name="confirm" />
        )}
        {step === "login" && (
          <Link className="justify-self-end text-sm" href="/forgot-password">
            Forgot password?
          </Link>
        )}
        {state.error && (
          <p role="alert" className="notice">
            {state.error}
          </p>
        )}
        <Button
          type="submit"
          name="mode"
          value={step}
          loading={busy}
          disabled={!connected}
        >
          {cta}
        </Button>
        {!connected && (
          <p role="status" className="notice">
            Organizer sign-in is waiting for the Supabase connection.{" "}
            <Link href="/">Browse events</Link>
          </p>
        )}
        {basic ? (
          <p className="text-center">
            {step === "login" ? "New to Gadar?" : "Already have an account?"}{" "}
            <Link href={(step === "login" ? "/signup" : "/login") + query}>
              {step === "login" ? "Sign up" : "Log in"}
            </Link>
          </p>
        ) : verifying ? (
          <p className="auth-resend">
            Didn’t receive it?{" "}
            {step === "verify" ? (
              <button
                name="mode"
                type="submit"
                value="resend"
                formNoValidate
                disabled={busy || seconds > 0}
              >
                {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
              </button>
            ) : (
              <button
                name="mode"
                type="submit"
                value="recovery-resend"
                formNoValidate
                disabled={busy || seconds > 0}
              >
                {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
              </button>
            )}
          </p>
        ) : null}
      </form>
    </>
  );
}
