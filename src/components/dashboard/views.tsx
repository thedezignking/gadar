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
  CalendarBlankIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  TicketIcon,
  ArrowUpRightIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useWorkspace, Logo } from "./workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { deleteDraft } from "@/app/dashboard/actions";
import {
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
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="workspace-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <Create />
    </div>
  );
}
function Empty({ filtered = false }: { filtered?: boolean }) {
  return (
    <div className="workspace-empty">
      {filtered ? (
        <MagnifyingGlassIcon size={44} weight="duotone" aria-hidden />
      ) : (
        <svg aria-hidden viewBox="0 0 200 110" width="200" height="110">
          <path d="M25 92Q100 -50 175 92Z" fill="#ffbd71" />
          <g transform="rotate(-10 100 60)">
            <rect
              x="38"
              y="24"
              width="124"
              height="70"
              rx="12"
              fill="#542746"
            />
            <path d="M130 27V91" stroke="#ffbd71" strokeDasharray="3 5" />
            <circle cx="74" cy="59" r="14" fill="#c53b16" />
            <path
              d="M98 48H116M98 59H116M98 70H111"
              stroke="#ffbd71"
              strokeWidth="4"
            />
          </g>
        </svg>
      )}
      <h2>
        {filtered ? "No matching events" : "Your first event starts here."}
      </h2>
      <p>
        {filtered
          ? "Try another search or status."
          : "Add the details, choose your tickets and bring your people together."}
      </p>
      {!filtered && <Create />}
    </div>
  );
}
export function DashboardView() {
  const { identity, events } = useWorkspace();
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
      <Heading
        title="Overview"
        description={
          identity.fullName
            ? "Welcome back, " + identity.fullName.split(" ")[0] + "."
            : "A little planning. A great gathering."
        }
      />
      <LogoutError />
      {!events.length ? (
        <Empty />
      ) : (
        <>
          <div className="workspace-counts">
            {[
              ["Upcoming events", counts.upcoming],
              ["Drafts", counts.drafts],
              ["Past events", counts.past],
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
                {["Upcoming", "Drafts"].map((v) => (
                  <button
                    aria-pressed={v === view}
                    onClick={() => set(v)}
                    key={v}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <Link href="/dashboard/events">
                View all events <ArrowRightIcon />
              </Link>
            </div>
            {shown.length ? (
              <EventRows events={shown} />
            ) : (
              <p className="p-8 text-muted-foreground">
                {view === "Drafts"
                  ? "You have no unfinished drafts."
                  : "No upcoming events yet."}{" "}
                <Link
                  className="text-primary underline"
                  href="/dashboard/events"
                >
                  See all events
                </Link>
              </p>
            )}
          </section>
          <div className="workspace-note">
            <UsersThreeIcon weight="duotone" size={30} />
            <div>
              <h2>A place for your people.</h2>
              <p>
                Share a published event’s link to help your community find it.
              </p>
            </div>
          </div>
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

export function EventRows({ events }: { events: OrganizerEvent[] }) {
  const { preview, remove, notify, basePath } = useWorkspace();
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
      "Event editing and management tools are coming soon. Your event record is available here.",
    );
  }
  return (
    <>
      <ul className="event-rows">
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
            <span className={"event-state state-" + e.status}>
              {e.status.charAt(0).toUpperCase() + e.status.slice(1)}
            </span>
            {e.changes && <span className="event-state">Unapplied edits</span>}
            <div className="row-actions">
              {e.status === "published" && e.slug && (
                <Link
                  href={
                    preview && !e.id.startsWith("sample-")
                      ? "/preview/events/" + e.id
                      : "/events/" + e.slug
                  }
                  aria-label={
                    (e.id.startsWith("sample-") ? "View demo " : "View ") +
                    e.title
                  }
                >
                  <ArrowUpRightIcon size={20} />
                </Link>
              )}
              <button
                onClick={() => manage(e)}
                aria-label={
                  (e.status === "draft" ? "Continue editing " : "Manage ") +
                  e.title
                }
              >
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
              variant="outline"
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
      <Heading
        title="Your events"
        description="From the first idea to the final guest."
      />
      {!events.length ? (
        <Empty />
      ) : (
        <section className="event-section">
          <div className="event-filters">
            <div className="relative">
              <MagnifyingGlassIcon
                aria-hidden
                size={20}
                className="absolute left-4 top-3.5 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search your events"
                placeholder="Search events"
                className="pl-12"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="sr-only" htmlFor="status">
              Event status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {eventStatuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="event-result" role="status">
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
export function SettingsView() {
  const { identity, preview } = useWorkspace();
  return (
    <>
      <Heading
        title="Settings"
        description="The identity behind your gatherings."
      />
      <section className="profile-settings">
        <h2>Organizer profile</h2>
        <p className="mb-5 text-sm text-muted-foreground">
          Profile editing will be available in a later phase.
        </p>
        <dl>
          {[
            ["Organizer name", identity.name],
            ["Full name", identity.fullName || "Not set"],
            ["Account email", identity.email],
            ["About", identity.bio || "No introduction added"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {preview && (
          <p className="mt-6 text-sm text-muted-foreground">
            This sample identity comes from the onboarding preview when
            available.
          </p>
        )}
      </section>
    </>
  );
}
export function EditorPlaceholder() {
  const { preview } = useWorkspace();
  return (
    <>
      <Heading
        title="Create event"
        description="Give your next gathering a home."
      />
      <section className="profile-settings grid justify-items-start gap-5">
        <TicketIcon size={40} weight="duotone" className="text-primary" />
        <h2>The event editor is next.</h2>
        <p>
          Creating and saving events will be available soon.
          {preview ? " You’re exploring the local workspace preview." : ""}
        </p>
        <Link className="text-primary underline" href="/dashboard/events">
          Back to your events
        </Link>
      </section>
    </>
  );
}
