"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  CompassIcon,
  TicketIcon,
  PlusIcon,
  ListIcon,
} from "@phosphor-icons/react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "./ui/dialog";
const notices = {
  "My tickets":
    "This preview contains demo events only. Ticket delivery and recovery will be available when live registration opens.",
};
type Panel = keyof typeof notices | "Menu" | null;

export default function SiteFrame({
  children,
  quick,
}: {
  children: React.ReactNode | ((create: () => void) => React.ReactNode);
  quick?: React.ReactNode;
}) {
  const [panel, setPanel] = useState<Panel>(null);
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/auth/status", { cache: "no-store", signal: controller.signal })
      .then((r) => r.json())
      .then((data) => setSignedIn(data.signedIn === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  function createEvent() {
    setPanel(null);
    router.push(
      signedIn
        ? "/dashboard/events/new"
        : "/signup?next=%2Fdashboard%2Fevents%2Fnew",
    );
  }
  const actions = (
    <>
      <Link href="/#explore" onClick={() => setPanel(null)}>
        <CompassIcon />
        Discover
      </Link>
      <button onClick={() => setPanel("My tickets")}>
        <TicketIcon />
        My tickets
      </button>
      <button onClick={createEvent}>
        <PlusIcon />
        Create event
      </button>
      <Button
        onClick={() => {
          setPanel(null);
          router.push(signedIn ? "/dashboard" : "/login");
        }}
      >
        {signedIn ? "Dashboard" : "Log in"}
      </Button>
    </>
  );
  const intro =
    panel && panel in notices ? notices[panel as keyof typeof notices] : null;
  return (
    <div className="discover">
      <header className="topbar">
        <div className="wrap">
          <Link className="brand" href="/">
            Gadar
          </Link>
          {quick} <nav className="desktop-nav">{actions}</nav>
          <button
            className="mobile-menu round"
            aria-label="Menu"
            onClick={() => setPanel("Menu")}
          >
            <ListIcon size={22} />
          </button>
        </div>
      </header>
      {typeof children === "function" ? children(createEvent) : children}{" "}
      <footer className="wrap">
        <Link className="brand" href="/">
          Gadar
        </Link>
        <span>Good things happen together.</span>
        <Link href="/#explore">Discover</Link>
        <button onClick={() => setPanel("My tickets")}>My tickets</button>
        <button onClick={createEvent}>Create event</button>
      </footer>
      <Dialog
        open={!!panel}
        onOpenChange={(value) => {
          if (!value) setPanel(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-auto p-6 sm:max-w-md">
          <DialogTitle className="pr-10 text-section">{panel}</DialogTitle>
          {panel === "Menu" && <nav className="menu-links">{actions}</nav>}

          {intro && (
            <>
              <DialogDescription className="text-base">
                {intro}
              </DialogDescription>
              <DialogClose render={<Button />}>Continue browsing</DialogClose>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
