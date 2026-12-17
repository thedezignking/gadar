"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  EyeIcon,
  CheckIcon,
  CloudArrowUpIcon,
  PlusIcon,
  TrashIcon,
  ImageIcon,
  TextBolderIcon,
  TextItalicIcon,
  ListBulletsIcon,
  LinkSimpleIcon,
  TicketIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { categories } from "@/lib/events";
import {
  emptyDraft,
  parseDraft,
  ready,
  type Draft,
  type TicketDraft,
  type SavedDraft,
} from "@/lib/editor/model";
import { localRead, localSave } from "@/lib/editor/local";
import { loadEditor, saveEditor } from "@/app/dashboard/editor-actions";
import { useWorkspace } from "@/components/dashboard/workspace";
import TicketForm from "./ticket-form";
import DraftPreview from "./preview";
import "./editor.css";

type Loaded = SavedDraft & { url: string };
export default function Editor({
  id,
  previewOnly = false,
}: {
  id?: string;
  previewOnly?: boolean;
}) {
  const { preview, basePath } = useWorkspace();
  const [loaded, setLoaded] = useState<Loaded | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!id) {
          if (active)
            setLoaded({
              data: emptyDraft(crypto.randomUUID()),
              version: 0,
              artwork: null,
              url: "",
            });
          return;
        }
        if (preview) {
          const data = (await localRead(id))[0];
          if (!data) throw Error("This local draft couldn’t be found.");
          if (active) setLoaded({ ...data, url: "" });
        } else {
          const result = await loadEditor(id);
          if ("error" in result) throw Error(result.error);
          if (active)
            setLoaded({
              data: result.draft,
              version: result.version,
              artwork: null,
              url: result.artworkUrl || "",
            });
        }
      } catch (err) {
        if (active)
          setError(
            err instanceof Error ? err.message : "Couldn’t open this draft.",
          );
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, preview]);
  if (error)
    return (
      <section className="profile-settings space-y-5">
        <h1 className="text-page">Draft unavailable</h1>
        <p role="alert">{error}</p>
        <Link href={basePath + "/events"} className="text-primary underline">
          Back to events
        </Link>
      </section>
    );
  if (!loaded)
    return (
      <p role="status" className="p-8">
        Opening your draft…
      </p>
    );
  return (
    <EditorForm
      key={loaded.data.id}
      initial={loaded}
      previewOnly={previewOnly}
    />
  );
}
function EditorForm({
  initial,
  previewOnly,
}: {
  initial: Loaded;
  previewOnly: boolean;
}) {
  const { preview, basePath } = useWorkspace();
  const [draft, setDraft] = useState(initial.data),
    [artwork, setArtwork] = useState<Blob | null>(initial.artwork),
    [remote, setRemote] = useState(initial.url),
    [localUrl, setLocalUrl] = useState("");
  const [hasSaved, setHasSaved] = useState(initial.version > 0);
  const [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState(""),
    [imageError, setImageError] = useState(""),
    [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<"preview" | "review" | "ticket" | null>(
      null,
    ),
    [ticket, setTicket] = useState<TicketDraft | null>(null),
    [formatPreview, setFormatPreview] = useState(false);
  const latest = useRef({ draft, artwork }),
    version = useRef(initial.version),
    generation = useRef(0),
    savedGeneration = useRef(0),
    inflight = useRef<Promise<boolean> | null>(null),
    needsUpload = useRef(false);
  const file = useRef<HTMLInputElement>(null),
    description = useRef<HTMLTextAreaElement>(null);
  const [link, setLink] = useState<string | null>(null),
    selection = useRef({ start: 0, end: 0 });
  useEffect(() => {
    latest.current = { draft, artwork };
  }, [draft, artwork]);
  useEffect(() => {
    if (!artwork) {
      // Synchronize a browser-owned object URL.
      setLocalUrl("");
      return;
    }
    const url = URL.createObjectURL(artwork);
    setLocalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [artwork]);
  const image = localUrl || remote;
  function change(patch: Partial<Draft>) {
    generation.current++;
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setSaveError("");
    setNotice("");
  }
  const persist = useCallback(
    async function persistDraft(): Promise<boolean> {
      if (inflight.current) {
        if (!(await inflight.current)) return false;
        if (savedGeneration.current !== generation.current)
          return persistDraft();
        return savedGeneration.current === generation.current;
      }
      if (savedGeneration.current === generation.current) return true;
      const snap = latest.current,
        gen = generation.current,
        wasUpload = needsUpload.current;
      const run = async () => {
        setSaving(true);
        setSaveError("");
        try {
          const data = parseDraft(snap.draft);
          let updatedPath = data.artworkPath;
          if (preview)
            version.current = await localSave({
              data,
              artwork: snap.artwork,
              version: version.current,
            });
          else {
            const form = new FormData();
            form.set("draft", JSON.stringify(data));
            form.set("revision", String(version.current));
            if (wasUpload && snap.artwork)
              form.set("artwork", snap.artwork, "event-artwork");
            const result = await saveEditor(form);
            if ("error" in result) throw Error(result.error);
            version.current = result.version;
            updatedPath = result.artworkPath;
          }
          if (gen === generation.current) {
            if (!preview && wasUpload) {
              needsUpload.current = false;
              setDraft((current) => ({ ...current, artworkPath: updatedPath }));
            }
            setDirty(false);
          }
          savedGeneration.current = gen;
          setHasSaved(true);
          if (location.pathname.endsWith("/new"))
            window.history.replaceState(
              null,
              "",
              basePath + "/events/" + data.id + "/edit",
            );
          return true;
        } catch (err) {
          setSaveError(
            err instanceof Error ? err.message : "Couldn’t save. Please retry.",
          );
          return false;
        } finally {
          setSaving(false);
          inflight.current = null;
        }
      };
      inflight.current = Promise.resolve().then(run);
      return inflight.current;
    },
    [preview, basePath],
  );
  useEffect(() => {
    if (!dirty || saveError) return;
    const timer = setTimeout(() => void persist(), 900);
    return () => clearTimeout(timer);
  }, [draft, artwork, dirty, saveError, persist]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (generation.current !== savedGeneration.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    function leave(e: MouseEvent) {
      const anchor = (e.target as HTMLElement).closest("a");
      if (
        !anchor ||
        !anchor.href ||
        anchor.target === "_blank" ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      if (
        generation.current !== savedGeneration.current &&
        !window.confirm("Your latest edits haven’t saved yet. Leave this page?")
      )
        e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, []);
  async function upload(chosen: File) {
    setImageError("");
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(chosen.type) ||
      chosen.size > 2 * 1024 * 1024
    ) {
      setImageError("Choose a JPG, PNG or WebP image under 2 MB.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(chosen);
      bitmap.close();
    } catch {
      setImageError("This image couldn’t open. Choose another file.");
      return;
    }
    needsUpload.current = true;
    setArtwork(chosen);
    change({ artworkPath: null });
  }
  function format(before: string, after: string) {
    const field = description.current;
    if (!field) return;
    const start = field.selectionStart,
      end = field.selectionEnd;
    const selected = draft.description.slice(start, end) || "your text";
    change({
      description:
        draft.description.slice(0, start) +
        before +
        selected +
        after +
        draft.description.slice(end),
    });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  }
  async function showPreview() {
    if (dirty && !(await persist())) return;
    setDialog("preview");
  }
  const problems = ready(draft, !!image || !!artwork || !!draft.artworkPath);
  if (previewOnly)
    return (
      <>
        <div className="editor-top">
          <Link href={basePath + "/events/" + draft.id + "/edit"}>
            <ArrowLeftIcon />
            Back to editor
          </Link>
        </div>
        <DraftPreview draft={draft} artwork={image} />
      </>
    );
  return (
    <div className="event-editor">
      <div className="editor-top">
        <Link href={basePath + "/events"}>
          <ArrowLeftIcon />
          Your events
        </Link>
        <span role="status" className={saveError ? "save-error" : "save-state"}>
          {saving
            ? "Saving…"
            : saveError
              ? "Couldn’t save"
              : dirty
                ? "Unsaved changes"
                : hasSaved
                  ? "Draft saved" + (preview ? " in this browser" : "")
                  : "New draft"}
        </span>
        <Button variant="outline" onClick={() => void showPreview()}>
          <EyeIcon />
          Preview
        </Button>
      </div>
      {saveError && (
        <div className="editor-save-error" role="alert">
          {saveError}
          <Button
            size="compact"
            variant="outline"
            onClick={() => void persist()}
          >
            Retry save
          </Button>
        </div>
      )}
      <div className="editor-title">
        <h1>{draft.title || "Create an event"}</h1>
        <p>A little planning. A great gathering.</p>
      </div>
      <div className="editor-columns">
        <aside id="artwork">
          <div className="editor-art-panel">
            <div
              className={"editor-drop fit-" + draft.artworkFit}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files[0];
                if (f) void upload(f);
              }}
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt="Selected event artwork"
                  onError={() => {
                    setImageError(
                      "Artwork couldn’t load. Choose a replacement.",
                    );
                    setRemote("");
                  }}
                />
              ) : (
                <div>
                  <ImageIcon size={40} weight="duotone" />
                  <strong>Add event artwork</strong>
                  <p>Drop your image here</p>
                </div>
              )}
            </div>
            <label className="art-label" htmlFor="event-artwork">
              <CloudArrowUpIcon size={20} />
              {image ? "Replace artwork" : "Choose image"}
            </label>
            <input
              ref={file}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              id="event-artwork"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.[0]) void upload(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <p className="text-sm text-muted-foreground">
              JPG, PNG or WebP · Up to 2 MB
              <br />
              Square recommended. Your original is preserved.
            </p>
            {image && (
              <>
                <label className="frame-choice">
                  Image frame
                  <select
                    value={draft.artworkFit}
                    onChange={(e) =>
                      change({
                        artworkFit: e.target.value as Draft["artworkFit"],
                      })
                    }
                  >
                    <option value="contain">Show full image</option>
                    <option value="cover">Fill square</option>
                  </select>
                </label>
                <button
                  className="text-sm text-primary"
                  onClick={() => {
                    setArtwork(null);
                    setRemote("");
                    needsUpload.current = false;
                    change({ artworkPath: null });
                  }}
                >
                  Remove image
                </button>
              </>
            )}
            {imageError && (
              <p role="alert" className="text-sm text-destructive">
                {imageError}
              </p>
            )}
            <nav aria-label="Editor sections" className="editor-section-nav">
              {[
                ["details", "Event details"],
                ["schedule", "Date and time"],
                ["location", "Location"],
                ["tickets", "Tickets"],
                ["visibility", "Visibility"],
              ].map(([id, title]) => (
                <a key={id} href={"#" + id}>
                  {title}
                </a>
              ))}
            </nav>
          </div>
        </aside>
        <div className="editor-fields">
          <section id="details">
            <h2>Event details</h2>
            <label>
              Event name
              <Input
                value={draft.title}
                maxLength={180}
                onChange={(e) => change({ title: e.target.value })}
                placeholder="Give your event a name"
              />
            </label>
            <label>
              Category
              <select
                value={draft.category}
                onChange={(e) => change({ category: e.target.value })}
              >
                <option value="">Choose a category</option>
                {categories.slice(1).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <div>
              <label htmlFor="event-description">About this event</label>
              <div className="rich-editor">
                <div className="rich-toolbar">
                  <button
                    title="Bold"
                    aria-label="Format bold"
                    onClick={() => format("**", "**")}
                  >
                    <TextBolderIcon />
                  </button>
                  <button
                    title="Italic"
                    aria-label="Format italic"
                    onClick={() => format("*", "*")}
                  >
                    <TextItalicIcon />
                  </button>
                  <button
                    title="List"
                    aria-label="Insert list"
                    onClick={() => format("\n- ", "")}
                  >
                    <ListBulletsIcon />
                  </button>
                  <button
                    title="Link"
                    aria-label="Insert link"
                    onClick={() => {
                      selection.current = {
                        start: description.current?.selectionStart || 0,
                        end: description.current?.selectionEnd || 0,
                      };
                      setLink("https://");
                    }}
                  >
                    <LinkSimpleIcon />
                  </button>
                  <button
                    className="format-preview"
                    aria-pressed={formatPreview}
                    onClick={() => setFormatPreview(!formatPreview)}
                  >
                    {formatPreview ? "Edit text" : "Preview formatting"}
                  </button>
                </div>
                {formatPreview ? (
                  <div className="formatted-editor">
                    <DraftDescription text={draft.description} />
                  </div>
                ) : (
                  <Textarea
                    id="event-description"
                    ref={description}
                    value={draft.description}
                    maxLength={20000}
                    className="description-input"
                    onChange={(e) => change({ description: e.target.value })}
                    placeholder="What can people look forward to?"
                  />
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Format with the toolbar. Preview shows how your description will
                look.
              </p>
            </div>
          </section>
          <section id="schedule">
            <h2>Date and time</h2>
            <div className="editor-pair">
              <label>
                Start
                <Input
                  type="datetime-local"
                  value={draft.start}
                  onChange={(e) => change({ start: e.target.value })}
                />
              </label>
              <label>
                End
                <Input
                  type="datetime-local"
                  value={draft.end}
                  onChange={(e) => change({ end: e.target.value })}
                />
              </label>
            </div>
            <label>
              Timezone
              <select
                value={draft.timezone}
                onChange={(e) =>
                  change({ timezone: e.target.value as Draft["timezone"] })
                }
              >
                <option value="Africa/Lagos">West Africa Time (WAT)</option>
                <option value="UTC">Coordinated Universal Time (UTC)</option>
              </select>
            </label>
            <p className="editor-hint">
              Dates use the selected timezone. Changing it keeps the time you
              entered.
            </p>
          </section>
          <section id="location">
            <h2>Location</h2>
            <div
              className="editor-segment"
              role="group"
              aria-label="Event format"
            >
              {(["in_person", "online"] as const).map((f) => (
                <button
                  key={f}
                  aria-pressed={draft.format === f}
                  onClick={() => change({ format: f })}
                >
                  {f === "online" ? "Online" : "In person"}
                </button>
              ))}
            </div>
            {draft.format === "in_person" ? (
              <>
                <label>
                  Venue
                  <Input
                    value={draft.venue}
                    onChange={(e) => change({ venue: e.target.value })}
                    maxLength={1000}
                    placeholder="Venue name"
                  />
                </label>
                <label>
                  Address
                  <Input
                    value={draft.address}
                    onChange={(e) => change({ address: e.target.value })}
                    maxLength={1000}
                    placeholder="Street address and city"
                  />
                </label>
              </>
            ) : (
              <label>
                Online event information
                <Textarea
                  value={draft.onlineInfo}
                  maxLength={1000}
                  onChange={(e) => change({ onlineInfo: e.target.value })}
                  placeholder="Tell attendees how to join."
                />
                <small className="text-muted-foreground">
                  Keep private meeting links out of the public description.
                </small>
              </label>
            )}
          </section>
          <section id="tickets">
            <div className="editor-section-heading">
              <h2>Tickets</h2>
              <button
                className="text-primary"
                onClick={() => {
                  setTicket(null);
                  setDialog("ticket");
                }}
              >
                <PlusIcon />
                Add ticket type
              </button>
            </div>
            {!draft.tickets.length && (
              <div className="no-tickets">
                <TicketIcon size={28} weight="duotone" />
                <p>Add a ticket type to set the price and number of places.</p>
              </div>
            )}
            {draft.tickets.map((t) => (
              <div className="editor-ticket" key={t.id}>
                <div>
                  <strong>{t.name}</strong>
                  <small>
                    {t.paid
                      ? "₦" + Number(t.price).toLocaleString("en-NG")
                      : "Free"}{" "}
                    · {t.quantity} places
                  </small>
                </div>
                <button
                  aria-label={"Edit " + t.name}
                  onClick={() => {
                    setTicket(t);
                    setDialog("ticket");
                  }}
                >
                  <PencilSimpleIcon />
                </button>
                <button
                  aria-label={"Remove " + t.name}
                  onClick={() =>
                    change({
                      tickets: draft.tickets.filter((item) => item.id !== t.id),
                    })
                  }
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
            {draft.tickets.some((t) => t.paid) && (
              <>
                <label>
                  Processing fees
                  <select
                    value={draft.feePayer}
                    onChange={(e) =>
                      change({ feePayer: e.target.value as Draft["feePayer"] })
                    }
                  >
                    <option value="">Choose who pays</option>
                    <option value="attendee">Pass fees to attendees</option>
                    <option value="organizer">Absorb fees</option>
                  </select>
                </label>
                <p className="editor-hint">
                  Paid tickets can be configured now. Publishing them requires
                  the payment setup in a later phase.
                </p>
              </>
            )}
          </section>
          <section id="visibility">
            <h2>Visibility</h2>
            {(["public", "unlisted"] as const).map((v) => (
              <label className="visibility-option" key={v}>
                <input
                  type="radio"
                  name="visibility"
                  checked={draft.visibility === v}
                  onChange={() => change({ visibility: v })}
                />
                <div>
                  <strong>{v === "public" ? "Public" : "Unlisted"}</strong>
                  <p>
                    {v === "public"
                      ? "People can find your published event on Gadar."
                      : "Only people with the event link can find it."}
                  </p>
                </div>
              </label>
            ))}
            <p className="editor-hint">
              Drafts are private regardless of this setting.
            </p>
          </section>
          <div className="editor-bottom">
            <span role="status">{notice}</span>
            <Button
              variant="outline"
              disabled={saving}
              onClick={async () => {
                if (await persist())
                  setNotice(
                    version.current
                      ? "Draft saved" + (preview ? " in this browser." : ".")
                      : "Add a detail to start your draft.",
                  );
              }}
            >
              <CheckIcon />
              Save draft
            </Button>
            <Button onClick={() => setDialog("review")}>Review event</Button>
          </div>
        </div>
      </div>
      <Dialog
        open={!!dialog}
        onOpenChange={(v) => {
          if (!v) setDialog(null);
        }}
      >
        <DialogContent
          className={
            "max-h-[90dvh] overflow-auto p-6 " +
            (dialog === "preview" ? "editor-preview-modal" : "sm:max-w-lg")
          }
        >
          <DialogTitle
            className={dialog === "preview" ? "sr-only" : "pr-10 text-section"}
          >
            {dialog === "ticket"
              ? ticket
                ? "Edit ticket type"
                : "Add ticket type"
              : dialog === "review"
                ? "Review your event"
                : "Private event preview"}
          </DialogTitle>
          {dialog === "preview" && (
            <DraftPreview draft={draft} artwork={image} />
          )}
          {dialog === "ticket" && (
            <TicketForm
              ticket={ticket}
              timezone={draft.timezone}
              cancel={() => setDialog(null)}
              save={(t) => {
                change({
                  tickets: ticket
                    ? draft.tickets.map((item) => (item.id === t.id ? t : item))
                    : [...draft.tickets, t],
                });
                setDialog(null);
              }}
            />
          )}
          {dialog === "review" && (
            <>
              <p>
                {problems.length
                  ? "A few details need attention before this event is ready."
                  : "Your event details are ready for review."}
              </p>
              {problems.length ? (
                <ul className="review-issues">
                  {problems.map((issue, i) => (
                    <li key={i}>
                      <button
                        onClick={() => {
                          setDialog(null);
                          requestAnimationFrame(() =>
                            document
                              .getElementById(issue.section)
                              ?.scrollIntoView({ block: "start" }),
                          );
                        }}
                      >
                        {issue.message}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <CheckIcon size={40} className="text-success" />
              )}
              <p className="editor-hint">
                Review the saved event in management to publish it or apply
                changes. Autosaved edits stay private until you confirm.
              </p>
              <Button
                onClick={async () => {
                  if (
                    (await persist()) &&
                    savedGeneration.current === generation.current &&
                    version.current > 0
                  )
                    window.location.assign(basePath + "/events/" + draft.id);
                }}
              >
                Go to event management
              </Button>
              <Button variant="outline" onClick={() => setDialog(null)}>
                Continue editing
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={link !== null}
        onOpenChange={(v) => {
          if (!v) setLink(null);
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle className="text-section">Add a link</DialogTitle>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!link || !/^https?:\/\//i.test(link)) {
                setImageError("Use an https:// or http:// link.");
                return;
              }
              const { start, end } = selection.current;
              change({
                description:
                  draft.description.slice(0, start) +
                  "[" +
                  (draft.description.slice(start, end) || "Link text") +
                  "](" +
                  link +
                  ")" +
                  draft.description.slice(end),
              });
              setLink(null);
            }}
          >
            <label>
              Web address
              <Input
                required
                type="url"
                value={link || ""}
                onChange={(e) => setLink(e.target.value)}
              />
            </label>
            <Button type="submit">Add link</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { FormattedDescription as DraftDescription } from "./description";
