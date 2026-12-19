"use client";
import { localRead, localChanged } from "@/lib/editor/local";
import { instant } from "@/lib/editor/model";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarBlankIcon,
  GearSixIcon,
  CompassIcon,
  TicketIcon,
  ArrowsLeftRightIcon,
  ListIcon,
  SignOutIcon,
  ArrowRightIcon,
  HouseSimpleIcon,
  CaretUpDownIcon,
} from "@phosphor-icons/react";
import { Menu } from "@base-ui/react/menu";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { signOut } from "@/app/auth/actions";
import type { OrganizerEvent, OrganizerIdentity } from "@/lib/dashboard";

type Store = {
  basePath: string;
  preview: boolean;
  identity: OrganizerIdentity;
  saveSample: (value: OrganizerIdentity) => void;
  events: OrganizerEvent[];
  remove: (id: string) => void;
  notify: (title: string, text: string) => void;
  /** TEMPORARY (design review): show the previous event cards. */
  beforeCards: boolean;
};
const Context = createContext<Store | null>(null);
export function useWorkspace() {
  const store = useContext(Context);
  if (!store) throw new Error("Workspace missing");
  return store;
}

function samples(): OrganizerEvent[] {
  // Whole hours keep server and browser renders identical.
  const start = Math.floor(Date.now() / 3600000) * 3600000;
  const date = (days: number) =>
    new Date(start + days * 86400000).toISOString();
  const event = (
    id: string,
    title: string,
    status: string,
    days: number | null,
    location: string | null,
    art: string | null,
    issued?: number,
    capacity?: number,
    extra: Partial<OrganizerEvent> = {},
  ): OrganizerEvent => ({
    id: "sample-" + id,
    title,
    slug:
      status === "published"
        ? title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
        : null,
    status,
    starts_at: days === null ? null : date(days),
    location,
    artwork: art && "/art/" + art + ".webp",
    issued,
    capacity,
    ...extra,
  });
  return [
    event(
      "print",
      "Lagos Print Club",
      "published",
      2,
      "Yaba, Lagos",
      "3",
      86,
      120,
    ),
    event("assembly", "Design Assembly Lagos", "draft", null, null, null),
    event(
      "sound",
      "The Lagos Sound Sessions",
      "published",
      8,
      "Muri Okunola Park, Lagos",
      "0",
      212,
      250,
    ),
    event(
      "run",
      "Run the City",
      "postponed",
      6,
      "Onikan, Lagos",
      "6",
      140,
      300,
    ),
    event(
      "picnic",
      "Palmwine Picnic",
      "published",
      12,
      "Jabi Lake Park, Abuja",
      "2",
      150,
      150,
    ),
    event(
      "jazz",
      "Jazz on the Terrace",
      "published",
      19,
      "Wuse 2, Abuja",
      "7",
      18,
      80,
      { changes: true },
    ),
    event(
      "jollof",
      "Sunday Jollof Club",
      "draft",
      26,
      "Lekki Phase 1, Lagos",
      "5",
    ),
    event(
      "after",
      "After Dark",
      "cancelled",
      10,
      "GRA Phase 2, Port Harcourt",
      "1",
      35,
      200,
    ),
    event(
      "ended",
      "A weekend with the community",
      "ended",
      -14,
      "Lagos",
      "8",
      60,
      60,
    ),
    event(
      "summit",
      "Build Africa Summit",
      "ended",
      -30,
      "Central Business District, Abuja",
      "4",
      412,
      500,
    ),
  ];
}
const nav = [
  ["Overview", "/dashboard", HouseSimpleIcon],
  ["Events", "/dashboard/events", CalendarBlankIcon],
  ["Settings", "/dashboard/settings", GearSixIcon],
] as const;

export default function Workspace({
  preview,
  identity: initial,
  records,
  children,
}: {
  preview: boolean;
  identity: OrganizerIdentity;
  records: OrganizerEvent[];
  children: React.ReactNode;
}) {
  const path = usePathname();
  const basePath = path.startsWith("/preview/dashboard")
    ? "/preview/dashboard"
    : "/dashboard";
  const [localEvents, setLocalEvents] = useState<OrganizerEvent[]>([]);
  const [beforeCards, setBeforeCards] = useState(false);
  const [sample, setIdentity] = useState(initial),
    [events, setEvents] = useState(records),
    [populated, setPopulated] = useState(false),
    [modal, setModal] = useState<{ title: string; text: string } | null>(null),
    [menu, showMenu] = useState(false);
  // /preview/dashboard?demo opens the preview with the sample events.
  useEffect(() => {
    if (!preview || !new URLSearchParams(location.search).has("demo")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEvents(samples());
    setPopulated(true);
  }, [preview]);
  useEffect(() => {
    if (!preview) return;
    try {
      const value = sessionStorage.getItem("gadar-onboarding-preview");
      if (value) {
        const data = JSON.parse(value);
        if (typeof data.name === "string") {
          // Read the external onboarding preview after hydration.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setIdentity({
            ...initial,
            name: data.name,
            fullName: data.full || "",
            bio: data.bio || "",
            website: data.website || "",
            logo: data.logo || null,
          });
        }
      }
    } catch {}
  }, [preview, initial]);
  useEffect(() => {
    if (!preview) return;
    let active = true,
      urls: string[] = [];
    async function reload() {
      try {
        const items = await localRead();
        if (!active) return;
        urls.forEach((u) => URL.revokeObjectURL(u));
        urls = [];
        setLocalEvents(
          items.map(({ data, artwork, publication, version }) => {
            const image = artwork ? URL.createObjectURL(artwork) : null;
            if (image) urls.push(image);
            return {
              id: data.id,
              title: data.title || "Untitled event",
              slug: publication?.slug || null,
              status: publication ? "published" : "draft",
              changes: !!publication && publication.version !== version,
              starts_at: instant(data.start, data.timezone),
              location:
                data.format === "online" ? "Online" : data.venue || null,
              artwork: image,
            };
          }),
        );
      } catch {}
    }
    void reload();
    window.addEventListener(localChanged, reload);
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
      window.removeEventListener(localChanged, reload);
    };
  }, [preview]);
  function switchSample() {
    setPopulated(!populated);
    setEvents(populated ? [] : samples());
  }
  const identity = preview ? sample : initial;
  const attending = path === basePath + "/tickets";
  function saveSample(value: OrganizerIdentity) {
    sessionStorage.setItem(
      "gadar-onboarding-preview",
      JSON.stringify({ ...value, full: value.fullName }),
    );
    setIdentity(value);
  }
  const close = () => showMenu(false);
  const navigation = (
    <>
      <nav aria-label="Workspace">
        {attending ? (
          <Link
            href={basePath + "/tickets"}
            aria-current="page"
            onClick={close}
          >
            <TicketIcon size={22} />
            My tickets
          </Link>
        ) : (
          nav.map(([title, href, Icon]) => {
            const target = href.replace("/dashboard", basePath);
            const active =
              path === target ||
              (target !== basePath && path.startsWith(target + "/"));
            return (
              <Link
                key={href}
                href={target}
                aria-current={active ? "page" : undefined}
                onClick={close}
              >
                <Icon
                  size={22}
                  weight={active ? "fill" : "regular"}
                  aria-hidden
                />
                {title}
              </Link>
            );
          })
        )}
      </nav>
      <div className="workspace-utils">
        <Link href="/#explore" onClick={close}>
          <CompassIcon size={22} />
          Discover events
        </Link>
        <Link
          className="mode-switch"
          onClick={close}
          href={basePath + (attending ? "/events" : "/tickets")}
        >
          {attending ? (
            <CalendarBlankIcon size={22} />
          ) : (
            <TicketIcon size={22} />
          )}
          {attending ? "My events" : "My tickets"}
          <ArrowsLeftRightIcon size={18} />
        </Link>
        <Account
          identity={identity}
          preview={preview}
          settings={basePath + "/settings"}
          onNavigate={close}
        />
      </div>
    </>
  );
  return (
    <Context.Provider
      value={{
        basePath,
        preview,
        identity,
        saveSample,
        events: [...localEvents, ...events],
        remove: (id) => setEvents(events.filter((e) => e.id !== id)),
        notify: (title, text) => setModal({ title, text }),
        beforeCards: preview && beforeCards,
      }}
    >
      <div className="workspace">
        <header className="workspace-top">
          <Link className="brand" href="/">
            Gadar
          </Link>
          <Link
            className="mobile-switch"
            href={basePath + (attending ? "/events" : "/tickets")}
          >
            {attending ? "My events" : "My tickets"}{" "}
            <ArrowsLeftRightIcon size={16} />
          </Link>
          <button
            className="workspace-mobile"
            aria-label="Open workspace navigation"
            aria-expanded={menu}
            onClick={() => showMenu(true)}
          >
            <ListIcon size={24} />
          </button>
        </header>
        <aside className="workspace-sidebar">
          <Link className="brand" href="/">
            Gadar
          </Link>
          {navigation}
        </aside>
        <div className="workspace-body">
          {preview && (
            <div className="workspace-preview">
              <p>
                <strong>Workspace preview</strong>
                <span> Changes stay in this browser.</span>
              </p>
              {(path === basePath || path === basePath + "/events") && (
                <div className="workspace-preview-actions">
                  {/* TEMPORARY (design review): before/after event cards. */}
                  <div
                    className="workspace-compare"
                    role="group"
                    aria-label="Event cards"
                  >
                    <span>Cards</span>
                    {[
                      ["Before", true],
                      ["After", false],
                    ].map(([label, value]) => (
                      <button
                        key={label as string}
                        aria-pressed={beforeCards === value}
                        onClick={() => setBeforeCards(value as boolean)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button onClick={switchSample}>
                    {populated ? "Show new organizer" : "Show sample events"}
                    <ArrowRightIcon size={16} />
                  </button>
                </div>
              )}
            </div>
          )}
          <main className="workspace-main">{children}</main>
        </div>
      </div>
      <Dialog open={menu} onOpenChange={showMenu}>
        <DialogContent className="workspace-drawer">
          <DialogTitle className="sr-only">Workspace</DialogTitle>
          <Link href="/" className="brand">
            Gadar
          </Link>
          {navigation}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!modal}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle className="pr-10 text-section">
            {modal?.title}
          </DialogTitle>
          <DialogDescription>{modal?.text}</DialogDescription>
        </DialogContent>
      </Dialog>
    </Context.Provider>
  );
}
/**
 * Who is signed in, with account actions. Sign out lives here rather than in
 * the navigation, because it ends the session instead of going somewhere.
 */
function Account({
  identity,
  preview,
  settings,
  onNavigate,
}: {
  identity: OrganizerIdentity;
  preview: boolean;
  settings: string;
  onNavigate: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const name = identity.name || identity.fullName || "Organizer";
  return (
    <div className="workspace-account">
      <Menu.Root>
        <Menu.Trigger className="account-trigger">
          <span className="account-avatar" aria-hidden>
            {identity.logo ? <Logo src={identity.logo} /> : name.charAt(0)}
          </span>
          <span className="account-name">
            <strong>{name}</strong>
            <small>{preview ? "Sample workspace" : identity.email}</small>
          </span>
          <CaretUpDownIcon size={18} aria-hidden />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            className="account-positioner"
            side="top"
            align="start"
            sideOffset={8}
          >
            <Menu.Popup className="account-menu">
              <Menu.LinkItem
                render={<Link href={settings} onClick={onNavigate} />}
              >
                <GearSixIcon size={20} aria-hidden />
                Organizer settings
              </Menu.LinkItem>
              {!preview && (
                <Menu.Item onClick={() => form.current?.requestSubmit()}>
                  <SignOutIcon size={20} aria-hidden />
                  Sign out
                </Menu.Item>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {!preview && <form ref={form} action={signOut} hidden />}
    </div>
  );
}

export function Logo({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  // Images are private, short-lived storage URLs and should not enter an optimization cache.
  return broken ? (
    <CalendarBlankIcon size={24} aria-hidden />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" onError={() => setBroken(true)} />
  );
}
