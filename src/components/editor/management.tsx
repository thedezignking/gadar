"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  WarningCircleIcon,
  ArrowRightIcon,
  EyeIcon,
  PencilSimpleIcon,
  ShareNetworkIcon,
  ArrowUpRightIcon,
  TicketIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useWorkspace } from "@/components/dashboard/workspace";
import { localRead, localPublish } from "@/lib/editor/local";
import { ready, instant, type SavedDraft } from "@/lib/editor/model";
import { loadEditor } from "@/app/dashboard/editor-actions";
import { publishEvent } from "@/app/dashboard/manage-actions";
import Registrations from "./registrations";
import ManageHelpers from "@/components/helpers/manage";
import EventLifecycle from "./event-lifecycle";
import {
  reviewEventChange,
  type ChangeReview,
} from "@/app/dashboard/manage-actions";
import "./editor.css";
type RecordData = SavedDraft & {
  url: string;
  status: string;
  slug: string | null;
  publishedVersion: number;
};
export default function Management({ id }: { id: string }) {
  const { preview, basePath, identity } = useWorkspace(),
    router = useRouter();
  const [record, setRecord] = useState<RecordData | null>(null),
    [failure, setFailure] = useState(""),
    [confirm, setConfirm] = useState(false),
    [pending, start] = useTransition(),
    [message, setMessage] = useState("");
  const [review, setReview] = useState<ChangeReview | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true,
      url = "";
    async function load() {
      try {
        if (preview) {
          const row = (await localRead(id))[0];
          if (!row) throw Error("This local event couldn’t be found.");
          if (row.artwork) url = URL.createObjectURL(row.artwork);
          if (active)
            setRecord({
              ...row,
              url,
              status: row.publication ? "published" : "draft",
              slug: row.publication?.slug || null,
              publishedVersion: row.publication?.version || 0,
            });
        } else {
          const result = await loadEditor(id);
          if ("error" in result) throw Error(result.error);
          if (active)
            setRecord({
              data: result.draft,
              version: result.version,
              artwork: null,
              url: result.artworkUrl || "",
              status: result.status,
              slug: result.slug,
              publishedVersion: result.publishedRevision,
            });
        }
        if (active) setFailure("");
      } catch (error) {
        if (active)
          setFailure(
            error instanceof Error
              ? error.message
              : "Couldn’t load this event.",
          );
      }
    }
    void load();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, preview, reload]);
  if (failure)
    return (
      <section className="profile-settings space-y-5">
        <h1 className="text-page">Event unavailable</h1>
        <p role="alert">{failure}</p>
        <Button onClick={() => setReload(reload + 1)}>Try again</Button>
        <Link className="block text-primary" href={basePath + "/events"}>
          Your events
        </Link>
      </section>
    );
  if (!record) return <p role="status">Loading event management…</p>;
  const d = record.data,
    published = record.status === "published",
    changed = published && record.version !== record.publishedVersion;
  const issues = ready(d, !!record.artwork || !!d.artworkPath);
  const paid = d.tickets.some((t) => t.paid);
  const edit = basePath + "/events/" + id + "/edit";
  const page = preview ? "/preview/events/" + id : "/events/" + record.slug;
  const groups = [
    ["Event information", "details"],
    ["Date and time", "schedule"],
    ["Artwork", "artwork"],
    ["Location", "location"],
    ["Ticket setup", "tickets"],
  ] as const;
  return (
    <div className="management">
      <Link
        className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"
        href={basePath + "/events"}
      >
        <ArrowLeftIcon />
        Your events
      </Link>
      <header className="manage-heading">
        <div className="manage-thumb">
          {record.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={record.url} alt="" />
          ) : (
            <TicketIcon size={32} weight="duotone" />
          )}
        </div>
        <div>
          <span className={"event-state state-" + record.status}>
            {published
              ? preview
                ? "Published in preview"
                : "Published"
              : record.status === "draft"
                ? "Draft"
                : record.status === "cancelled"
                  ? "Cancelled"
                  : "Postponed"}
          </span>
          <h1>{d.title || "Untitled event"}</h1>
          <p>
            {d.start
              ? new Date(instant(d.start, d.timezone)!).toLocaleString(
                  "en-GB",
                  {
                    timeZone: d.timezone,
                    dateStyle: "medium",
                    timeStyle: "short",
                  },
                )
              : "Date not set"}{" "}
            · {d.format === "online" ? "Online" : d.venue || "Venue not set"}
          </p>
        </div>
      </header>
      <div className="manage-actions">
        {["draft", "published"].includes(record.status) && (
          <Link className="workspace-create" href={edit}>
            <PencilSimpleIcon />
            Edit event
          </Link>
        )}
        <Link
          className="manage-outline"
          href={basePath + "/events/" + id + "/preview"}
        >
          <EyeIcon />
          Private preview
        </Link>
        {published && (
          <Link className="manage-outline" href={page}>
            <ArrowUpRightIcon />
            {preview ? "View local publication" : "View event"}
          </Link>
        )}
      </div>
      {record.status !== "draft" && !published ? (
        <section className="manage-panel">
          <h2>
            {record.status === "cancelled"
              ? "Event cancelled"
              : "Event postponed"}
          </h2>
          <p>
            Registration and admission are stopped. History and bookings are
            retained.
          </p>
          <Link href={page}>View event notice</Link>
        </section>
      ) : published && !changed ? (
        <section className="manage-panel published-notice">
          <CheckCircleIcon size={36} weight="duotone" />
          <h2>
            {preview
              ? "Published in this browser"
              : "Your event page is published."}
          </h2>
          <p>
            {preview
              ? "This simulates publishing. The page is available only in this browser."
              : "You can share the event page now. Guests can register for free from the event page."}
          </p>
          <div className="manage-url">
            <input
              aria-label="Event URL"
              readOnly
              value={page}
              onFocus={(e) => e.target.select()}
            />
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.origin + page);
                  setMessage("Event link copied.");
                } catch {
                  setMessage("Select the event URL to copy it.");
                }
              }}
            >
              <ShareNetworkIcon />
              Copy link
            </Button>
          </div>
          <span role="status" className="text-sm">
            {message}
          </span>
        </section>
      ) : (
        <section className="manage-panel">
          <h2>
            {changed ? "Review unpublished changes" : "Ready to publish?"}
          </h2>
          <p>
            {changed
              ? "Your live page keeps its previous details until you apply these edits."
              : "Finish these details before making your event page available."}
          </p>
          <ul className="readiness">
            {groups.map(([title, section]) => {
              const errors = issues.filter((e) => e.section === section);
              return (
                <li key={section}>
                  {errors.length ? (
                    <WarningCircleIcon className="text-caution" size={24} />
                  ) : (
                    <CheckCircleIcon className="text-success" size={24} />
                  )}
                  <div>
                    <strong>{title}</strong>
                    {errors.map((e, i) => (
                      <small key={i}>{e.message}</small>
                    ))}
                  </div>
                  <Link href={edit + "#" + section}>
                    {errors.length ? "Finish setup" : "Edit"}
                    <ArrowRightIcon />
                  </Link>
                </li>
              );
            })}
          </ul>
          {paid && (
            <p className="editor-hint">
              Paid or mixed tickets require payment setup. Only free-only events
              can be published in this phase.
            </p>
          )}
          <Button
            disabled={!!issues.length || paid}
            onClick={async () => {
              setMessage("");
              setReview(null);
              setConfirm(true);
              if (!preview && changed) {
                try {
                  const r = await reviewEventChange(id, record.version);
                  if ("error" in r) setMessage(r.error);
                  else setReview(r);
                } catch {
                  setMessage("Couldn’t review notifications. Try again.");
                }
              }
            }}
          >
            {changed
              ? "Review and apply changes"
              : preview
                ? "Publish preview"
                : "Publish event"}
          </Button>
        </section>
      )}
      <div className="manage-panels">
        <section className="manage-panel">
          <h2>Ticket types</h2>
          {d.tickets.length ? (
            d.tickets.map((t) => (
              <div className="manage-ticket" key={t.id}>
                <strong>{t.name}</strong>
                <span>
                  {t.paid
                    ? "₦" + Number(t.price).toLocaleString("en-NG")
                    : "Free"}{" "}
                  · {t.quantity} places
                </span>
              </div>
            ))
          ) : (
            <p>No ticket types yet.</p>
          )}
        </section>
        <section className="manage-panel">
          <h2>Visibility</h2>
          <strong>{d.visibility === "public" ? "Public" : "Unlisted"}</strong>
          <p>
            {d.visibility === "unlisted"
              ? "Accessible to anyone with its link. Excluded from discovery."
              : "Listed in homepage discovery and accessible by link."}
          </p>
        </section>
      </div>
      {record.status !== "draft" && !preview && <Registrations id={id} />}
      {!preview && ["published", "postponed"].includes(record.status) && (
        <EventLifecycle
          id={id}
          revision={record.version}
          status={record.status}
          onDone={() => {
            setReload(reload + 1);
            router.refresh();
          }}
        />
      )}
      {!preview && record.status !== "draft" && (
        <ManageHelpers id={id} status={record.status} />
      )}
      <p className="editor-hint">
        Published events retain their history and cannot be deleted.
      </p>
      <Dialog
        open={confirm}
        onOpenChange={(v) => {
          if (!pending) setConfirm(v);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-auto p-6 sm:max-w-lg">
          <DialogTitle className="pr-8 text-section">
            {changed
              ? "Apply event changes?"
              : preview
                ? "Publish local preview?"
                : "Publish your event?"}
          </DialogTitle>
          <DialogDescription>
            {preview
              ? "This creates a local publication preview, without publishing to Supabase."
              : changed
                ? "Schedule and venue changes notify guests automatically. Artwork and description edits stay silent."
                : "Your event page will be accessible to anyone with its link."}
          </DialogDescription>
          {changed &&
            !preview &&
            (review ? (
              <section className="space-y-3">
                <h3>Attendee notification preview</h3>
                {review.changes.length ? (
                  <>
                    <p>
                      {review.recipients} booking emails will be queued.
                      Existing ticket identities stay the same.
                    </p>
                    {review.changes.map((c) => (
                      <p key={c.field}>
                        <strong>{c.field}</strong>
                        <br />
                        {c.before || "—"} → {c.after || "—"}
                      </p>
                    ))}
                  </>
                ) : (
                  <p>
                    No schedule or venue changes. No attendee email will be
                    sent.
                  </p>
                )}
              </section>
            ) : (
              <p role="status">Loading notification preview…</p>
            ))}
          <strong className="text-xl">{d.title}</strong>
          <dl className="confirmation-facts">
            <dt>When</dt>
            <dd>
              {d.start.replace("T", " ")} → {d.end.replace("T", " ")} ·{" "}
              {d.timezone === "UTC" ? "UTC" : "WAT"}
            </dd>
            <dt>Where</dt>
            <dd>
              {d.format === "online"
                ? "Online event"
                : d.venue + ", " + d.address}
            </dd>
            <dt>Visibility</dt>
            <dd>
              {d.visibility === "unlisted"
                ? "Unlisted · Link access only"
                : "Public · Listed in discovery and open to registration"}
            </dd>
            <dt>Tickets</dt>
            <dd>
              {d.tickets.map((t) => (
                <p key={t.id}>
                  {t.name} · Free · {t.quantity} places
                </p>
              ))}
            </dd>
          </dl>
          <p className="editor-hint">
            Guests can register as soon as the page is published.
          </p>
          {message && (
            <p role="alert" className="text-destructive">
              {message}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => setConfirm(false)}
            >
              Keep editing
            </Button>
            <Button
              loading={pending}
              disabled={changed && !preview && !review}
              onClick={() =>
                start(async () => {
                  try {
                    const result = preview
                      ? {
                          slug: await localPublish(
                            id,
                            record.version,
                            identity.name,
                          ),
                        }
                      : await publishEvent(id, record.version);
                    if ("error" in result) {
                      setMessage(result.error || "Couldn’t publish.");
                      return;
                    }
                    setConfirm(false);
                    setReload(reload + 1);
                    router.refresh();
                  } catch (error) {
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : "Couldn’t publish. Please retry.",
                    );
                  }
                })
              }
            >
              {changed
                ? "Apply changes"
                : preview
                  ? "Publish preview"
                  : "Publish event"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
