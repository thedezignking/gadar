"use client";

import { useState } from "react";
import {
  SquaresFourIcon,
  PaletteIcon,
  TextAaIcon,
} from "@phosphor-icons/react";
import { Sunroom } from "@/components/sunroom";
import { Colours, Typography } from "@/components/foundations";
import { Examples } from "@/components/examples";
import { cn } from "@/lib/utils";

const views = [
  ["Components", SquaresFourIcon, Examples],
  ["Colours", PaletteIcon, Colours],
  ["Typography", TextAaIcon, Typography],
] as const;

export default function Home() {
  const [active, setActive] = useState(0);
  const View = views[active][2];
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-18 max-w-[1264px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <span className="text-[30px] font-bold tracking-[-.065em] text-primary">
            Gadar
          </span>
          <span className="border-l pl-4 font-medium text-muted-foreground">
            Design system
          </span>
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            v0.1
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-[1264px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Sunroom />
        <nav
          aria-label="Design system"
          className="mb-7 mt-4 flex justify-between gap-1 border-b sm:justify-start sm:gap-8"
        >
          {views.map(([label, Icon], index) => (
            <button
              key={label}
              onClick={() => setActive(index)}
              aria-pressed={active === index}
              className={cn(
                "flex min-h-14 items-center gap-2 border-b-[3px] text-sm font-semibold sm:text-base",
                active === index
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                className="hidden min-[420px]:block"
                aria-hidden
                weight={active === index ? "fill" : "regular"}
                size={20}
              />
              {label}
            </button>
          ))}
        </nav>
        <View />
      </main>
    </>
  );
}
