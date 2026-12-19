"use client";
import { localDelete } from "@/lib/editor/local";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
function Link({ href, ...props }: React.ComponentProps<typeof NextLink>) {
  const { basePath } = useWorkspace();
  return (
    <NextLink
      href={
        typeof href === "string" && href.startsWith("/dashboard")
          ? href.replace("/dashboard", basePath)
          : href
      }
      {...props}
    />
  );
}
import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRightIcon,
  CaretRightIcon,
  CalendarBlankIcon,
  NotePencilIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  ArrowUpRightIcon,
} from "@phosphor-icons/react";
import { useWorkspace, Logo } from "./workspace";
import { Button } from "@/components/ui/button";
import { EventStatus, UnappliedEdits } from "@/components/ui/status";
import { Input } from "@/components/ui/input";
import { EmptyState, EventIllustration } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { deleteDraft } from "@/app/dashboard/actions";
import {
  dateParts,
  eventDate,
  eventCounts,
  eventStatuses,
  type OrganizerEvent,
} from "@/lib/dashboard";
function Create() {
  return (
    <Link className="workspace-create" href="/dashboard/events/new">
      <PlusIcon size={19} weight="bold" aria-hidden />
      Create event
    </Link>
  );
}
function Heading({
  title,
  create = true,
}: {
  title: string;
  create?: boolean;
}) {
  return (
    <div className="workspace-heading">
      <div>
        <h1>{title}</h1>
      </div>
      {create && <Create />}
    </div>
  );
}
function Empty({ filtered = false }: { filtered?: boolean }) {
  return filtered ? (
    <EmptyState
      inset
      art={<MagnifyingGlassIcon size={48} weight="duotone" aria-hidden />}
      title="No matching events"
    >
      Try another search or status.
    </EmptyState>
  ) : (
    <EmptyState
      art={<EventIllustration />}
      title="Your first event starts here."
      action={<Create />}
    >
      Add the details, choose your tickets and bring your people together.
    </EmptyState>
  );
}
export function DashboardView() {
  const { events } = useWorkspace();
  const counts = eventCounts(events);
  const drafts = events.filter((e) => e.status === "draft"),
    upcoming = events
      .filter(
        (e) =>
          e.status === "published" &&
          !!e.starts_at &&
          new Date(e.starts_at) > new Date(),
      )
      .sort((a, b) => a.starts_at!.localeCompare(b.starts_at!));
  const [view, set] = useState("Upcoming");
  const shown = view === "Drafts" ? drafts : upcoming;
  return (
    <>
      <Heading title="Overview" create={!!events.length} />
      <LogoutError />
      {!events.length ? (
        <Empty />
      ) : (
        <>
          <div className="workspace-counts">
            {[
              ["Upcoming", counts.upcoming],
              ["Drafts", counts.drafts],
              ["Past", counts.past],
            ].map(([title, value]) => (
              <div key={title}>
                <span>{title}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <section className="event-section">
            <div className="workspace-section-head">
              <div className="workspace-tabs">
                {(
                  [
                    ["Upcoming", upcoming.length],
                    ["Drafts", drafts.length],
                  ] as const
                ).map(([v, n]) => (
                  <button
                    aria-pressed={v === view}
                    aria-label={`${v}, ${n}`}
                    onClick={() => set(v)}
                    key={v}
                  >
                    {v}
                    <span className="tab-count" aria-hidden>
                      {n}
                    </span>
                  </button>
                ))}
              </div>
              <Link href="/dashboard/events">
                View all <CaretRightIcon size={14} weight="bold" aria-hidden />
              </Link>
            </div>
            {shown.length ? (
              <EventRows events={shown} />
            ) : view === "Drafts" ? (
              <EmptyState
                inset
                art={<NotePencilIcon size={48} weight="duotone" aria-hidden />}
                title="No drafts"
              >
                Events you start but haven’t published are saved here.
              </EmptyState>
            ) : (
              <EmptyState
                inset
                art={
                  <CalendarBlankIcon size={48} weight="duotone" aria-hidden />
                }
                title="No upcoming events"
              >
                Publish an event and it will show up here with its date and
                registrations.
              </EmptyState>
            )}
          </section>
        </>
      )}
    </>
  );
}
function LogoutError() {
  return useSearchParams().get("error") === "logout" ? (
    <p role="alert" className="mb-6 text-destructive">
      Sign-out failed. Check your connection and try again.
    </p>
  ) : null;
}

/** Registration meter: places taken against places offered. */
function Places({ issued, capacity }: { issued: number; capacity: number }) {
  const full = issued >= capacity;
  return (
    <div className="ecard-places" data-full={full || undefined}>
      <p>
        {full ? (
          <strong>Full</strong>
        ) : (
          <strong>{issued.toLocaleString("en-NG")}</strong>
        )}
        <span>
          {full
            ? capacity.toLocaleString("en-NG") + " registered"
            : "/ " + capacity.toLocaleString("en-NG") + " registered"}
        </span>
      </p>
      <span className="ecard-meter" aria-hidden>
        <span
          style={{ width: Math.min(100, (issued / capacity) * 100) + "%" }}
        />
      </span>
    </div>
  );
}

/** "Today", "Tomorrow" or "In 8 days" for upcoming events. */
function countdown(value: string | null) {
  if (!value) return null;
  const days = Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);
  if (days < 0) return null;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return "In " + days + " days";
}

export function EventRows({ events }: { events: OrganizerEvent[] }) {
  const { preview, remove, notify, basePath, beforeCards } = useWorkspace();
  const router = useRouter();
  const [deleting, setDelete] = useState<OrganizerEvent | null>(null),
    [pending, start] = useTransition(),
    [error, setError] = useState("");
  function manage(e: OrganizerEvent) {
    if (!e.id.startsWith("sample-")) {
      router.push(basePath + "/events/" + e.id);
      return;
    }

    notify(
      e.status === "draft" ? "Continue editing" : "Manage event",
      "This sample is read-only. Create an event to try the editor.",
    );
  }
  return (
    <>
      {/* TEMPORARY (design review): the previous cards, for before/after. */}
      {beforeCards ? (
        <ul className="legacy-rows">
          {events.map((e) => (
            <li key={e.id}>
              <div className="row-art">
                {e.artwork ? (
                  <Logo src={e.artwork} />
                ) : (
                  <CalendarBlankIcon size={28} weight="duotone" aria-hidden />
                )}
              </div>
              <div className="row-info">
                <h3>{e.title}</h3>
                <p>{eventDate(e.starts_at)}</p>
                {e.location && <small>{e.location}</small>}
              </div>
              <div className="row-status">
                <EventStatus status={e.status} />
                {e.changes && <UnappliedEdits />}
              </div>
              <div className="row-actions">
                {e.status === "published" && e.slug && (
                  <Link
                    href={"/events/" + e.slug}
                    aria-label={"View " + e.title}
                  >
                    <ArrowUpRightIcon size={20} />
                  </Link>
                )}
                <button onClick={() => manage(e)}>
                  {e.status === "draft" ? "Continue editing" : "Manage event"}
                  <ArrowRightIcon aria-hidden size={16} />
                </button>
                {e.status === "draft" && (
                  <button
                    className="delete-draft"
                    aria-label={"Delete draft " + e.title}
                    onClick={() => {
                      setError("");
                      setDelete(e);
                    }}
                  >
                    <TrashIcon size={19} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="event-rows">
          {events.map((e) => {
            const when = dateParts(e.starts_at);
            const live = e.status === "published";
            const draft = e.status === "draft";
            const soon = live ? countdown(e.starts_at) : null;
            return (
              <li key={e.id} className="ecard" data-status={e.status}>
                <div className="ecard-art">
                  {e.artwork ? <Logo src={e.artwork} /> : <EventIllustration />}
                  {when && (
                    <span className="ecard-date" aria-hidden>
                      <strong>{when.day}</strong>
                      {when.month}
                    </span>
                  )}
                  {live ? (
                    soon && (
                      <span className="ecard-tag" suppressHydrationWarning>
                        {soon}
                      </span>
                    )
                  ) : (
                    <span className="ecard-tag">
                      {e.status.charAt(0).toUpperCase() + e.status.slice(1)}
                    </span>
                  )}
                </div>
                <div className="ecard-body">
                  <h3>
                    <button
                      className="ecard-main"
                      onClick={() => manage(e)}
                      aria-label={
                        (draft ? "Continue editing " : "Manage ") + e.title
                      }
                    >
                      {e.title}
                    </button>
                  </h3>
                  <p className="ecard-meta">
                    {when
                      ? [when.weekday, when.time]
                          .concat(e.location || [])
                          .join(" · ")
                      : "Date not set"}
                  </p>
                  {e.changes && <UnappliedEdits />}
                  <div className="ecard-foot">
                    {live && e.capacity ? (
                      <Places issued={e.issued ?? 0} capacity={e.capacity} />
                    ) : draft ? (
                      <span className="ecard-next">
                        Continue editing
                        <CaretRightIcon size={14} weight="bold" aria-hidden />
                      </span>
                    ) : (
                      e.capacity !== undefined && (
                        <p className="ecard-final">
                          <strong>
                            {(e.issued ?? 0).toLocaleString("en-NG")}
                          </strong>{" "}
                          registered
                        </p>
                      )
                    )}
                    {live && e.slug && (
                      <Link
                        className="ecard-action"
                        href={
                          preview && !e.id.startsWith("sample-")
                            ? "/preview/events/" + e.id
                            : "/events/" + e.slug
                        }
                        aria-label={
                          (e.id.startsWith("sample-")
                            ? "View demo "
                            : "View ") +
                          e.title +
                          " public page"
                        }
                        title="View public page"
                      >
                        <ArrowUpRightIcon size={18} />
                      </Link>
                    )}
                    {draft && (
                      <button
                        className="ecard-action delete-draft"
                        aria-label={"Delete draft " + e.title}
                        title="Delete draft"
                        onClick={() => {
                          setError("");
                          setDelete(e);
                        }}
                      >
                        <TrashIcon size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog
        open={!!deleting}
        onOpenChange={(v) => {
          if (!v && !pending) setDelete(null);
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle className="pr-8 text-section">
            Delete this draft?
          </DialogTitle>
          <DialogDescription>
            “{deleting?.title}” will be removed. This action cannot be undone.
            {preview ? " This only removes sample data." : ""}
          </DialogDescription>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setDelete(null)}
            >
              Keep draft
            </Button>
            <Button
              variant="destructive"
              loading={pending}
              onClick={() =>
                start(async () => {
                  if (!deleting) return;
                  if (!preview) {
                    const result = await deleteDraft(deleting.id);
                    if (result.error) {
                      setError(result.error);
                      return;
                    }
                  }
                  if (preview && !deleting.id.startsWith("sample-")) {
                    try {
                      await localDelete(deleting.id);
                    } catch {
                      setError("Couldn’t delete the browser draft. Try again.");
                      return;
                    }
                  }
                  remove(deleting.id);
                  setDelete(null);
                })
              }
            >
              Delete draft
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function EventsView() {
  const { events } = useWorkspace(),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("All events");
  const filtered = events.filter(
    (e) =>
      (status === "All events" ||
        e.status.toLowerCase() === status.toLowerCase()) &&
      [e.title, e.location || ""]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Heading title="Events" create={!!events.length} />
      {!events.length ? (
        <Empty />
      ) : (
        <section className="event-section">
          <div className="event-filters">
            <div
              className="workspace-tabs"
              role="group"
              aria-label="Event status"
            >
              {eventStatuses.map((s) => (
                <button
                  key={s}
                  aria-pressed={status === s}
                  onClick={() => setStatus(s)}
                >
                  {s === "Draft" ? "Drafts" : s}
                </button>
              ))}
            </div>
            <div className="relative event-search">
              <MagnifyingGlassIcon
                aria-hidden
                size={20}
                className="absolute left-3 top-2.5 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search your events"
                placeholder="Search events"
                className="pl-10"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div
            className={
              query || status !== "All events" ? "event-result" : "sr-only"
            }
            role="status"
          >
            {filtered.length} {filtered.length === 1 ? "event" : "events"}
            {(query || status !== "All events") && (
              <button
                onClick={() => {
                  setQuery("");
                  setStatus("All events");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
          {filtered.length ? (
            <EventRows events={filtered} />
          ) : (
            <Empty filtered />
          )}
        </section>
      )}
    </>
  );
}
