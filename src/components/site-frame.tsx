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
import SiteFooter from "./site-footer";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
type Panel = "Menu" | null;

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
      <Link
        href={signedIn ? "/dashboard/tickets" : "/tickets"}
        onClick={() => setPanel(null)}
      >
        <TicketIcon />
        My tickets
      </Link>
      <div className="nav-pair">
        <Button
          variant="secondary"
          className="nav-button nav-login"
          onClick={() => {
            setPanel(null);
            router.push(signedIn ? "/dashboard/events" : "/login");
          }}
        >
          {signedIn ? "My events" : "Log in"}
        </Button>
        <Button className="nav-button" onClick={createEvent}>
          <PlusIcon weight="bold" />
          Create event
        </Button>
      </div>
    </>
  );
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
      <SiteFooter signedIn={signedIn} createEvent={createEvent} />
      <Dialog
        open={!!panel}
        onOpenChange={(value) => {
          if (!value) setPanel(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-auto p-6 sm:max-w-md">
          <DialogTitle className="pr-10 text-section">{panel}</DialogTitle>
          {panel === "Menu" && <nav className="menu-links">{actions}</nav>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
