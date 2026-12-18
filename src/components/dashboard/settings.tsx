"use client";

import { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings } from "@/app/dashboard/settings/actions";
import { useWorkspace, Logo } from "./workspace";

export function SettingsView() {
  const { identity, preview, saveSample } = useWorkspace();
  const [personal, setPersonal] = useState(true);
  const [full, setFull] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [website, setWebsite] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null | undefined>(undefined);
  const file = useRef<File | null>(null);
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const image = logo === undefined ? identity.logo : logo;
  function clear() {
    setError("");
    setSaved(false);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || reading) return;
    clear();
    const data = new FormData(event.currentTarget);
    const value = String(data.get("name") || "").trim();
    if (!value) return setError("Enter a name.");
    if (!personal) {
      if (website?.trim() && !/^https?:\/\//i.test(website.trim()))
        return setError("Enter a website starting with https:// or http://.");
      if (file.current) data.set("logo", file.current);
      if (logo === null) data.set("remove", "yes");
    }
    setPending(true);
    try {
      if (preview)
        saveSample(
          personal
            ? { ...identity, fullName: value }
            : {
                ...identity,
                name: value,
                bio: (bio ?? identity.bio).trim(),
                website: (website ?? identity.website ?? "").trim(),
                logo: image,
              },
        );
      else {
        const result = await saveSettings(data);
        if (result.error) {
          setError(result.error);
          return;
        }
      }
      if (personal) setFull(value);
      else {
        setName(value);
        setBio((bio ?? identity.bio).trim());
        setWebsite((website ?? identity.website ?? "").trim());
        file.current = null;
        setLogo(undefined);
      }
      setSaved(true);
    } catch {
      setError(
        preview
          ? "Couldn’t save in this browser. Check available storage."
          : "Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <div className="workspace-heading">
        <h1>Settings</h1>
      </div>
      <div
        className="workspace-tabs"
        role="group"
        aria-label="Settings sections"
      >
        {["Personal details", "Organizer profile"].map((label, index) => (
          <button
            key={label}
            disabled={pending || reading}
            aria-pressed={personal === (index === 0)}
            onClick={() => {
              clear();
              setPersonal(index === 0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <form className="settings-form" onSubmit={submit} onChange={clear}>
        <input
          type="hidden"
          name="section"
          value={personal ? "personal" : "organizer"}
        />
        <fieldset disabled={pending}>
          {personal ? (
            <>
              <legend>Account information</legend>
              <div className="settings-pair">
                <label>
                  Full name
                  <Input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={160}
                    value={full ?? identity.fullName}
                    onChange={(e) => setFull(e.target.value)}
                  />
                </label>
                <label>
                  Sign-in email
                  <Input type="email" readOnly value={identity.email} />
                </label>
              </div>
            </>
          ) : (
            <>
              <legend>Organizer details</legend>
              <div className="settings-logo">
                <span>
                  {image ? (
                    <Logo key={image} src={image} />
                  ) : (
                    (name ?? identity.name).slice(0, 1).toUpperCase()
                  )}
                </span>
                <div>
                  <label className="logo-picker">
                    <UploadSimpleIcon size={17} />
                    {image ? "Replace logo" : "Upload logo"}
                    <input
                      className="sr-only"
                      type="file"
                      disabled={reading}
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const selected = e.target.files?.[0];
                        e.target.value = "";
                        if (!selected) return;
                        if (
                          !/^image\/(png|jpeg|webp)$/.test(selected.type) ||
                          !selected.size ||
                          selected.size > 2097152
                        ) {
                          setError("Choose a JPG, PNG or WebP up to 2 MB.");
                          return;
                        }
                        setReading(true);
                        const reader = new FileReader();
                        reader.onload = () => {
                          file.current = selected;
                          setLogo(String(reader.result));
                        };
                        reader.onerror = () =>
                          setError("Choose a readable image.");
                        reader.onloadend = () => setReading(false);
                        reader.readAsDataURL(selected);
                      }}
                    />
                  </label>
                  {image && (
                    <Button
                      size="compact"
                      variant="ghost"
                      type="button"
                      disabled={reading}
                      onClick={() => {
                        clear();
                        file.current = null;
                        setLogo(null);
                      }}
                    >
                      Remove
                    </Button>
                  )}
                  <p>JPG, PNG or WebP up to 2 MB</p>
                </div>
              </div>
              <div className="settings-pair">
                <label>
                  Organizer name
                  <Input
                    name="name"
                    autoComplete="organization"
                    required
                    maxLength={160}
                    value={name ?? identity.name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  Website (optional)
                  <Input
                    type="url"
                    name="website"
                    placeholder="https://"
                    maxLength={500}
                    value={website ?? identity.website ?? ""}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </label>
              </div>
              <label>
                Bio (optional)
                <Textarea
                  name="bio"
                  rows={4}
                  maxLength={500}
                  value={bio ?? identity.bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </label>
              <p>
                Published events keep the organizer name from their last
                publication.
              </p>
            </>
          )}
        </fieldset>
        {error && (
          <p className="text-destructive" role="alert">
            {error}
          </p>
        )}
        <div className="settings-actions">
          <Button disabled={reading} loading={pending} type="submit">
            Save changes
          </Button>
          {saved && (
            <span role="status">
              <CheckCircleIcon size={18} />
              {preview ? "Saved in this tab" : "Saved"}
            </span>
          )}
        </div>
      </form>
      {personal && !preview && (
        <section className="settings-security">
          <h2>Security</h2>
          <Link href="/forgot-password">Reset password</Link>
        </section>
      )}
    </>
  );
}
