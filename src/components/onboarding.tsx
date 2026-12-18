"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRightIcon,
  CameraIcon,
  CheckCircleIcon,
  UsersThreeIcon,
  XIcon,
} from "@phosphor-icons/react";
import { completeOnboarding } from "@/app/onboarding/actions";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export default function Onboarding({
  preview = false,
  next,
  email,
  fullName,
}: {
  preview?: boolean;
  next: string;
  email: string;
  fullName: string;
}) {
  const [state, action, busy] = useActionState(
    completeOnboarding,
    {} as { error?: string },
  );
  const [name, setName] = useState(""),
    [full, setFull] = useState(fullName),
    [bio, setBio] = useState(""),
    [photo, setPhoto] = useState(""),
    [error, setError] = useState(""),
    [done, setDone] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!preview) return;
    try {
      const saved = sessionStorage.getItem("gadar-onboarding-preview");
      if (saved) {
        const p = JSON.parse(saved);
        // Restore the browser's external preview storage after hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setName(p.name);
        setFull(p.full);
        setBio(p.bio);
        setDone(true);
      }
    } catch {}
  }, [preview]);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  function remove() {
    if (file.current) file.current.value = "";
    setPhoto("");
    setError("");
  }
  const create = next === "/dashboard/events/new";
  return (
    <main className="min-h-svh bg-background">
      <header className="mx-auto flex max-w-[1000px] items-center justify-between px-5 py-6">
        <Link href="/" className="brand">
          Gadar
        </Link>
        <Link
          className="text-sm text-muted-foreground hover:text-foreground hover:underline"
          href="/"
        >
          Back to events
        </Link>
      </header>
      <div className="mx-auto max-w-[520px] px-5 pb-16 pt-5 sm:pt-10">
        {preview && (
          <p className="mb-6 rounded-control bg-apricot/20 px-4 py-3 text-sm text-plum">
            Local preview · No account is created. Your sample details stay in
            this browser tab.
          </p>
        )}
        {done ? (
          <section className="grid gap-5 rounded-panel border bg-card p-7">
            <CheckCircleIcon
              size={44}
              weight="duotone"
              className="text-success"
              aria-hidden
            />
            <h1 className="text-page">Meet your organizer profile</h1>
            <p className="break-words text-xl font-semibold">{name}</p>
            <p className="break-words text-muted-foreground">
              {bio || "Ready to bring people together."}
            </p>
            <p className="text-sm">
              This preview shows how your organizer identity will appear.
              Onboarding, the workspace and event editor will connect to your
              account when Supabase is ready.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setDone(false);
                try {
                  sessionStorage.removeItem("gadar-onboarding-preview");
                } catch {}
              }}
            >
              Edit sample profile
            </Button>
          </section>
        ) : (
          <>
            <UsersThreeIcon
              weight="duotone"
              size={40}
              className="mb-4 text-plum"
              aria-hidden
            />
            <h1 className="text-page">Let’s set up your organizer profile.</h1>
            <p className="mb-7 mt-3 text-muted-foreground">
              This is how people will recognize your events.
            </p>
            <form
              action={preview ? undefined : action}
              onSubmit={
                preview
                  ? (e) => {
                      e.preventDefault();
                      if (error) return;
                      try {
                        sessionStorage.setItem(
                          "gadar-onboarding-preview",
                          JSON.stringify({ name, full, bio }),
                        );
                      } catch {}
                      setDone(true);
                    }
                  : undefined
              }
              className="grid gap-6"
            >
              <input type="hidden" name="next" value={next} />
              <div className="flex items-center gap-4">
                <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border bg-card text-plum">
                  {photo ? (
                    <Image
                      unoptimized
                      fill
                      src={photo}
                      alt="Selected organizer image"
                      className="object-cover"
                    />
                  ) : (
                    <CameraIcon size={30} aria-hidden />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="logo"
                    className="block cursor-pointer font-semibold text-primary"
                  >
                    Add a photo or logo{" "}
                    <span className="sr-only">(optional)</span>
                  </label>
                  <input
                    ref={file}
                    id="logo"
                    name="logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="mt-2 w-full max-w-[240px] text-sm"
                    aria-describedby="logo-hint"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setError("");
                      setPhoto("");
                      if (f) {
                        if (
                          !["image/png", "image/jpeg", "image/webp"].includes(
                            f.type,
                          ) ||
                          f.size > 2 * 1024 * 1024
                        ) {
                          e.target.value = "";
                          setError(
                            "Choose a JPG, PNG or WebP image under 2 MB.",
                          );
                          return;
                        }
                        setPhoto(URL.createObjectURL(f));
                      }
                    }}
                  />
                  <p
                    id="logo-hint"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    Optional · JPG, PNG or WebP, up to 2 MB
                  </p>
                  {(photo || error) && (
                    <button
                      type="button"
                      className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-primary"
                      onClick={remove}
                    >
                      <XIcon />
                      Remove image
                    </button>
                  )}
                </div>
              </div>
              <label className="grid gap-2 font-semibold">
                Your full name
                <Input
                  name="full_name"
                  required
                  maxLength={160}
                  autoComplete="name"
                  value={full}
                  onChange={(e) => setFull(e.target.value)}
                  placeholder="Your name"
                />
                <span className="text-sm font-normal text-muted-foreground">
                  Used for your account.
                </span>
              </label>
              <label className="grid gap-2 font-semibold">
                Organizer name
                <Input
                  name="name"
                  required
                  maxLength={160}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name or community"
                />
                <span className="text-sm font-normal text-muted-foreground">
                  Hosting as yourself? You can use your name.
                </span>
              </label>
              {name.trim() && (
                <p className="-mt-2 break-words rounded-control bg-apricot/20 p-4 text-sm text-plum">
                  Your events will show “Hosted by{" "}
                  <strong>{name.trim()}</strong>”.
                </p>
              )}
              <label className="grid gap-2 font-semibold">
                About your organizer <span className="sr-only">(optional)</span>
                <Textarea
                  className="min-h-28 resize-y text-base"
                  name="bio"
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="A short introduction for attendees."
                />
                <span className="text-sm font-normal text-muted-foreground">
                  Optional · {bio.length}/500 characters
                </span>
              </label>
              <div className="text-sm">
                <span className="font-semibold">Account email</span>
                <p className="mt-1 break-all text-muted-foreground">{email}</p>
              </div>
              {(error || state.error) && (
                <p
                  role="alert"
                  className="rounded-control bg-destructive/5 p-4 text-sm text-destructive"
                >
                  {error || state.error}
                </p>
              )}
              <Button type="submit" loading={busy}>
                {preview
                  ? "Preview organizer profile"
                  : create
                    ? "Continue to create event"
                    : "Continue to dashboard"}
                <ArrowRightIcon weight="bold" aria-hidden />
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
