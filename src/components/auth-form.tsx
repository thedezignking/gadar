"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { EyeIcon, EyeSlashIcon, GoogleLogoIcon } from "@phosphor-icons/react";
import { authenticate } from "@/app/auth/actions";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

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
    "If your account exists, check your inbox for a reset code.",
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
}: {
  mode: Mode;
  next: string;
  initialEmail: string;
  notice: string;
  connected: boolean;
  google: boolean;
}) {
  const [state, action, busy] = useActionState(
    authenticate,
    {} as { error?: string; verify?: boolean; email?: string },
  );
  const step = state.verify ? "verify" : mode;
  const [heading, hint, cta] = copy[step];
  const basic = step === "login" || step === "signup";
  const query =
    next === "/dashboard" ? "" : "?next=" + encodeURIComponent(next);
  return (
    <>
      <form action={action} id="google-auth" hidden>
        <input type="hidden" name="mode" value="google" />
        <input type="hidden" name="next" value={next} />
      </form>
      <form action={action} className="auth-form">
        <input type="hidden" name="next" value={next} />
        <div>
          <h1>{heading}</h1>
          <p>{hint}</p>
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
              variant="outline"
              disabled={busy || !google}
            >
              <GoogleLogoIcon weight="bold" aria-hidden />
              Continue with Google
            </Button>
            <div className="line">or</div>
          </>
        )}
        <label>
          Email address
          <Input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            defaultValue={state.email || initialEmail}
            readOnly={step === "verify"}
          />
        </label>
        {(step === "verify" || step === "reset") && (
          <label>
            Confirmation code
            <Input
              type="text"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              required
              placeholder="Enter the code"
            />
          </label>
        )}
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
        ) : (
          <>
            {step === "verify" && (
              <button
                className="resend"
                name="mode"
                type="submit"
                value="resend"
                formNoValidate
                disabled={busy}
              >
                Resend code
              </button>
            )}
            {step === "reset" && (
              <Link href="/forgot-password">Request another code</Link>
            )}
            <Link className="text-center" href={"/login" + query}>
              Back to login
            </Link>
          </>
        )}
      </form>
    </>
  );
}
