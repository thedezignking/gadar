"use client";
import SiteFrame from "../site-frame";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  SquaresFourIcon,
  MusicNotesIcon,
  CodeIcon,
  BriefcaseIcon,
  PaletteIcon,
  ForkKnifeIcon,
  BarbellIcon,
  GraduationCapIcon,
  HandsPrayingIcon,
  UsersThreeIcon,
  MartiniIcon,
  SlidersHorizontalIcon,
  MagnifyingGlassIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  eventsFor,
  categories,
  cities,
  defaults,
  dates,
  prices,
  matches,
  type Filters,
  type Listing,
} from "@/lib/events";
import { Card, Featured } from "./cards";
import { Search, Pick, FilterForm } from "./filters";

const icons = [
  SquaresFourIcon,
  MusicNotesIcon,
  CodeIcon,
  BriefcaseIcon,
  PaletteIcon,
  ForkKnifeIcon,
  BarbellIcon,
  GraduationCapIcon,
  HandsPrayingIcon,
  UsersThreeIcon,
  MartiniIcon,
];
type Panel = "Filters" | "Search" | null;
function state(params: URLSearchParams) {
  const f = { ...defaults };
  for (const key of Object.keys(f) as (keyof Filters)[])
    f[key] = params.get(key) ?? f[key];
  if (!cities.includes(f.city)) f.city = defaults.city;
  if (!categories.some((c) => c === f.category)) f.category = defaults.category;
  if (!dates.includes(f.date)) f.date = defaults.date;
  if (!prices.includes(f.price)) f.price = defaults.price;
  if (f.sort !== "Newly added") f.sort = defaults.sort;
  return f;
}
export default function Discovery({
  day,
  live,
  liveFailed,
}: {
  day: number;
  /** Published public events, mapped to listings on the server. */
  live: Listing[];
  liveFailed: boolean;
}) {
  const params = useSearchParams();
  const filters = state(params);
  // Featuring is curated by hand, so the rail keeps the labelled demos.
  const demos = eventsFor(day);
  const events = [...live, ...demos];
  const results = matches(events, filters, day);
  const limit = Math.max(8, Number(params.get("show")) || 8);
  const [initial, setInitial] = useState<Partial<Filters>>({});
  function showFilters(patch: Partial<Filters> = {}) {
    setInitial(patch);
    setPanel("Filters");
  }
  const [panel, setPanel] = useState<Panel>(null);
  const [compact, setCompact] = useState(false);

  const hero = useRef<HTMLDivElement>(null);
  const explore = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setCompact(entry.boundingClientRect.bottom < 75),
      { rootMargin: "-75px 0px 0px" },
    );
    observer.observe(hero.current!);
    return () => observer.disconnect();
  }, []);
  function apply(patch: Partial<Filters>, scroll = false) {
    const next = { ...filters, ...patch };
    if (next.date !== "Custom dates") next.from = next.to = "";
    if (next.price !== "Price range") next.min = next.max = "";
    const url = new URLSearchParams();
    for (const key of Object.keys(next) as (keyof Filters)[])
      if (next[key] !== defaults[key]) url.set(key, next[key]);
    window.history.pushState(null, "", url.size ? "?" + url : "/");
    setPanel(null);
    if (scroll) requestAnimationFrame(() => explore.current?.scrollIntoView());
  }
  const search = (
    <Search
      key={JSON.stringify([filters.q, filters.city])}
      filters={filters}
      apply={(p) => apply(p, true)}
    />
  );
  const active = Object.keys(defaults).some(
    (k) => filters[k as keyof Filters] !== defaults[k as keyof Filters],
  );
  return (
    <SiteFrame
      quick={
        compact && (
          <button
            className="quick"
            aria-label="Search events"
            onClick={() => setPanel("Search")}
          >
            <MagnifyingGlassIcon size={20} />
            <span>Search events</span>
          </button>
        )
      }
    >
      {(createEvent) => (
        <>
          <main className="wrap">
            <div ref={hero} className="welcome">
              <div>
                <h1>
                  Good things
                  <br />
                  happen{" "}
                  <span>
                    together.
                    <svg viewBox="0 0 260 16" aria-hidden="true">
                      <path
                        d="M2 13Q107 -5 256 9Q261 12 253 12Q142 5 6 16Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                </h1>
                <p>
                  Discover events, meet people and find your next experience.
                </p>
              </div>
              <Image
                className="friends"
                src="/art/friends.webp"
                width={1080}
                height={720}
                alt=""
                preload
                unoptimized
              />
              {search}
            </div>
            <Featured items={demos.slice(0, 5)} back={params.toString()} />
            <section id="explore" ref={explore}>
              <div className="section-head">
                <h2>Explore events</h2>
                <button className="filter-button" onClick={() => showFilters()}>
                  <SlidersHorizontalIcon size={19} />
                  Filters
                </button>
              </div>
              <div className="categories">
                {categories.map((c, i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={c}
                      aria-pressed={filters.category === c}
                      onClick={(e) => {
                        apply({ category: c });
                        e.currentTarget.scrollIntoView({
                          block: "nearest",
                          inline: "nearest",
                        });
                      }}
                    >
                      <Icon
                        size={25}
                        weight={filters.category === c ? "fill" : "regular"}
                      />
                      {c}
                    </button>
                  );
                })}
              </div>
              <div className="tools">
                <Pick
                  label="Date"
                  options={dates}
                  value={filters.date}
                  change={(date) =>
                    date === "Custom dates"
                      ? showFilters({ date })
                      : apply({ date })
                  }
                />
                <Pick
                  label="Price"
                  options={prices}
                  value={filters.price}
                  change={(price) =>
                    price === "Price range"
                      ? showFilters({ price })
                      : apply({ price })
                  }
                />
                <Pick
                  label="Location"
                  options={cities}
                  value={filters.city}
                  change={(city) => apply({ city })}
                />
                <Pick
                  label="Sort by"
                  options={["Upcoming", "Newly added"]}
                  value={filters.sort}
                  change={(sort) => apply({ sort })}
                />
              </div>
              {liveFailed && (
                <p role="alert" className="mb-4 text-sm text-muted-foreground">
                  Live events couldn’t load just now. Showing demo events.
                  Refresh to try again.
                </p>
              )}
              <div className="results-line" role="status">
                {active && (
                  <>
                    <span>
                      {results.length}{" "}
                      {results.length === 1 ? "event" : "events"}
                      {filters.q && " for “" + filters.q + "”"}
                      {filters.date === "Custom dates" &&
                        " · " + filters.from + " to " + filters.to}
                      {filters.price === "Price range" &&
                        " · ₦" +
                          (filters.min || 0) +
                          " – " +
                          (filters.max ? "₦" + filters.max : "no limit")}
                    </span>
                    <button onClick={() => apply(defaults)}>Clear all</button>
                  </>
                )}
              </div>
              <div className="listing-grid">
                {results.slice(0, limit).map((e) => (
                  <Card key={e.id} item={e} back={params.toString()} />
                ))}
              </div>
              {!results.length && (
                <div className="empty">
                  <MagnifyingGlassIcon size={44} weight="duotone" />
                  <h3>No matching events</h3>
                  <p>Try a different city, date or search term.</p>
                  <Button variant="outline" onClick={() => apply(defaults)}>
                    Show all events
                  </Button>
                </div>
              )}
              {results.length > limit && (
                <Button
                  className="mx-auto mt-10 flex"
                  variant="outline"
                  onClick={() => {
                    const url = new URLSearchParams(params);
                    url.set("show", String(limit + 8));
                    window.history.pushState(null, "", "?" + url);
                  }}
                >
                  Load more events
                </Button>
              )}
            </section>
            <section className="host">
              <div>
                <h2>Bring your people together.</h2>
                <p>Create, share and manage your next event with Gadar.</p>
              </div>
              <Button onClick={createEvent}>
                Create an event <ArrowRightIcon weight="bold" />
              </Button>
            </section>
          </main>
          <Dialog
            open={!!panel}
            onOpenChange={(value) => {
              if (!value) setPanel(null);
            }}
          >
            <DialogContent
              className={
                "max-h-[90dvh] overflow-auto p-6 sm:max-w-md " +
                (panel === "Filters" ? "sheet" : "")
              }
            >
              <DialogTitle className="pr-10 text-section">{panel}</DialogTitle>
              {panel === "Filters" && (
                <FilterForm
                  filters={{ ...filters, ...initial }}
                  apply={(p) => apply(p, true)}
                />
              )}
              {panel === "Search" && search}{" "}
            </DialogContent>
          </Dialog>
        </>
      )}
    </SiteFrame>
  );
}
