"use client";
import { localRead, localChanged } from "@/lib/editor/local";
import { instant } from "@/lib/editor/model";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SquaresFourIcon,
  CalendarBlankIcon,
  GearSixIcon,
  ArrowUpRightIcon,
  CaretDownIcon,
  ListIcon,
  SignOutIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/auth/actions";
import type { OrganizerEvent, OrganizerIdentity } from "@/lib/dashboard";

type Store = {
  basePath: string;
  preview: boolean;
  identity: OrganizerIdentity;
  events: OrganizerEvent[];
  remove: (id: string) => void;
  notify: (title: string, text: string) => void;
};
const Context = createContext<Store | null>(null);
export function useWorkspace() {
  const store = useContext(Context);
  if (!store) throw new Error("Workspace missing");
  return store;
}

function samples(): OrganizerEvent[] {
  const start = Date.now();
  const date = (days: number) =>
    new Date(start + days * 86400000).toISOString();
  return [
    {
      id: "sample-print",
      title: "Lagos Print Club",
      slug: "lagos-print-club",
      status: "published",
      starts_at: date(8),
      location: "Yaba, Lagos",
      artwork: "/art/3.webp",
    },
    {
      id: "sample-assembly",
      title: "Design Assembly Lagos",
      slug: null,
      status: "draft",
      starts_at: null,
      location: null,
      artwork: null,
    },
    {
      id: "sample-sound",
      title: "The Lagos Sound Sessions",
      slug: "the-lagos-sound-sessions",
      status: "published",
      starts_at: date(15),
      location: "Muri Okunola Park, Lagos",
      artwork: "/art/0.webp",
    },
    {
      id: "sample-ended",
      title: "A weekend with the community",
      slug: null,
      status: "ended",
      starts_at: date(-14),
      location: "Lagos",
      artwork: "/art/8.webp",
    },
  ];
}
const nav = [
  ["Overview", "/dashboard", SquaresFourIcon],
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
  const [identity, setIdentity] = useState(initial),
    [events, setEvents] = useState(records),
    [populated, setPopulated] = useState(false),
    [modal, setModal] = useState<{ title: string; text: string } | null>(null),
    [account, showAccount] = useState(false),
    [menu, showMenu] = useState(false);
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
  const links = (
    <>
      {nav.map(([title, href, Icon]) => (
        <Link
          onClick={() => showMenu(false)}
          key={href}
          href={href.replace("/dashboard", basePath)}
          aria-current={
            (
              href === "/dashboard"
                ? path === href.replace("/dashboard", basePath)
                : path.startsWith(href.replace("/dashboard", basePath))
            )
              ? "page"
              : undefined
          }
        >
          <Icon
            size={21}
            weight={
              (
                href === "/dashboard"
                  ? path === href.replace("/dashboard", basePath)
                  : path.startsWith(href.replace("/dashboard", basePath))
              )
                ? "fill"
                : "regular"
            }
            aria-hidden
          />
          {title}
        </Link>
      ))}
    </>
  );
  return (
    <Context.Provider
      value={{
        basePath,
        preview,
        identity,
        events: [...localEvents, ...events],
        remove: (id) => setEvents(events.filter((e) => e.id !== id)),
        notify: (title, text) => setModal({ title, text }),
      }}
    >
      <div className="workspace">
        <header className="workspace-top">
          <Link className="brand" href="/">
            Gadar
          </Link>
          <span className="workspace-label">Organizer workspace</span>
          <Link className="view-site" href="/">
            View site <ArrowUpRightIcon size={16} />
          </Link>
          <button
            className="account-button"
            onClick={() => showAccount(true)}
            aria-label="Open account menu"
          >
            <span>
              {(identity.fullName || identity.name).slice(0, 1).toUpperCase()}
            </span>
            <CaretDownIcon size={14} />
          </button>
          <button
            className="workspace-mobile"
            aria-label="Open workspace navigation"
            onClick={() => showMenu(true)}
          >
            <ListIcon size={24} />
          </button>
        </header>
        <aside className="workspace-sidebar">
          <div className="organizer-id">
            <div className="organizer-mark">
              {identity.logo ? (
                <Logo src={identity.logo} />
              ) : (
                identity.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <strong>{identity.name}</strong>
            <small>Organizer</small>
          </div>
          <nav aria-label="Workspace">{links}</nav>
          <Link href="/" className="back-site">
            Good things happen together.
            <ArrowUpRightIcon size={16} />
          </Link>
        </aside>
        <div className="workspace-body">
          {preview && (
            <div className="workspace-preview">
              <p>
                <strong>Workspace preview</strong>
                <span>
                  {" "}
                  Sample records only. Changes here do not affect live events.
                </span>
              </p>
              <button onClick={switchSample}>
                {populated ? "Show new organizer" : "Show sample events"}
                <ArrowRightIcon size={16} />
              </button>
            </div>
          )}
          <main className="workspace-main">{children}</main>
        </div>
      </div>
      <Dialog
        open={account || menu || !!modal}
        onOpenChange={(open) => {
          if (!open) {
            showAccount(false);
            showMenu(false);
            setModal(null);
          }
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle className="pr-10 text-section">
            {account ? "Your account" : menu ? "Workspace" : modal?.title}
          </DialogTitle>
          {account ? (
            <>
              <p className="break-words font-semibold">
                {identity.fullName || identity.name}
              </p>
              <p className="break-all text-muted-foreground">
                {identity.email}
              </p>
              {preview ? (
                <p className="text-sm">
                  This is a local preview. No account is signed in.
                </p>
              ) : (
                <form action={signOut}>
                  <Button variant="outline" type="submit">
                    <SignOutIcon />
                    Sign out
                  </Button>
                </form>
              )}
            </>
          ) : menu ? (
            <nav className="workspace-menu">{links}</nav>
          ) : (
            <DialogDescription>{modal?.text}</DialogDescription>
          )}
        </DialogContent>
      </Dialog>
    </Context.Provider>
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
