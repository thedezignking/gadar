"use client";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  MapPinIcon,
} from "@phosphor-icons/react";
import { useState, useRef, useEffect } from "react";
import type { Listing } from "@/lib/events";

import { designs } from "@/lib/posters";
export function Artwork({ item, eager }: { item: Listing; eager?: boolean }) {
  const [failed, fail] = useState(false);
  if (item.image && !failed)
    return (
      // Public artwork is an immutable Supabase upload, served as stored.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={
          "absolute inset-0 size-full " +
          (item.fit === "cover" ? "object-cover" : "object-contain")
        }
        loading={eager ? "eager" : "lazy"}
        onError={() => fail(true)}
        src={item.image}
        alt=""
      />
    );
  const art = failed
    ? ["#ffbd71", "#542746", "#cc4418", "Gadar"]
    : designs[item.art];
  if (!art)
    return (
      <Image
        className="object-cover"
        loading={eager ? "eager" : "lazy"}
        onError={() => fail(true)}
        fill
        unoptimized
        src={"/art/" + item.art + ".webp"}
        alt=""
      />
    );
  return (
    <div
      aria-hidden
      className="poster"
      style={{ background: art[0], color: art[1] }}
    >
      <svg viewBox="0 0 200 200" fill={art[2]}>
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse
            key={i}
            cx="100"
            cy="49"
            rx={item.art === "design" ? 15 : 9}
            ry="49"
            transform={"rotate(" + (i * 360) / 14 + " 100 100)"}
          />
        ))}
        <circle cx="100" cy="100" r="20" fill={art[1]} />
      </svg>
      <strong>{art[3]}</strong>
    </div>
  );
}
function path(id: string, back?: string) {
  return "/events/" + id + (back ? "?from=" + encodeURIComponent(back) : "");
}
type Props = { items: Listing[]; back?: string };
export function Featured({ items, back }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, set] = useState([true, false]);
  useEffect(() => {
    const el = rail.current!;
    const update = () =>
      set([
        el.scrollLeft < 2,
        el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
      ]);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  function move(dir: number) {
    const el = rail.current!;
    el.scrollBy({
      left:
        dir *
        ((el.children[1] as HTMLElement).offsetLeft -
          (el.children[0] as HTMLElement).offsetLeft),
    });
  }
  return (
    <section aria-label="Featured events">
      <div className="section-head">
        <h2>Featured events</h2>
        <div className="flex gap-2">
          {[ArrowLeftIcon, ArrowRightIcon].map((Icon, i) => (
            <button
              key={i}
              className="round"
              aria-label={
                i ? "Next featured events" : "Previous featured events"
              }
              disabled={edges[i]}
              onClick={() => move(i ? 1 : -1)}
            >
              <Icon size={20} />
            </button>
          ))}
        </div>
      </div>
      <div ref={rail} className="rail">
        {items.map((e) => (
          <Link href={path(e.id, back)} className="feature" key={e.id}>
            <div className="feature-art">
              <Artwork item={e} />
              <span className="demo">Demo</span>
            </div>
            <div className="caption">
              <h3>{e.title}</h3>
              <span>
                {e.when} · {e.city}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function Card({ item: e, back }: { item: Listing; back?: string }) {
  return (
    <Link className="event-card" href={path(e.id, back)}>
      <div className="square">
        <Artwork item={e} />
        {!e.live && <span className="demo">Demo</span>}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {e.when} · {e.time} WAT
      </p>
      <h3 className="my-1 text-lg leading-6">{e.title}</h3>
      <p className="flex items-center gap-1 text-sm text-muted-foreground">
        <MapPinIcon size={16} />
        {e.city === "Online"
          ? "Online"
          : [e.venue, e.city].filter(Boolean).join(", ")}
      </p>
      <p className="mt-2 font-semibold">{e.cost}</p>
    </Link>
  );
}
