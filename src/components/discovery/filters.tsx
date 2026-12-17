import { useState } from "react";
import {
  CaretDownIcon,
  MapPinIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import { cities, dates, prices, defaults, type Filters } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Pick({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label className="pick">
      <span>{value}</span>
      <CaretDownIcon size={15} aria-hidden />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
type Props = { filters: Filters; apply: (patch: Partial<Filters>) => void };
export function Search({ filters, apply }: Props) {
  const [city, setCity] = useState(filters.city);
  return (
    <form
      role="search"
      className="finder"
      onSubmit={(e) => {
        e.preventDefault();
        apply({
          q: String(new FormData(e.currentTarget).get("q")).trim(),
          city,
        });
      }}
    >
      <label>
        <MagnifyingGlassIcon size={22} />
        <input
          name="q"
          type="search"
          aria-label="Search events"
          placeholder="Search events"
          defaultValue={filters.q}
        />
      </label>
      <div className="city">
        <MapPinIcon size={21} />
        <Pick
          label="Search location"
          options={cities}
          value={city}
          change={setCity}
        />
      </div>
      <Button type="submit">Search</Button>
    </form>
  );
}
export function FilterForm({ filters, apply }: Props) {
  const [draft, set] = useState(filters);
  function patch(p: Partial<Filters>) {
    set({ ...draft, ...p });
  }
  return (
    <form
      className="filter-form grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        apply(draft);
      }}
    >
      {(
        [
          ["city", "Location", cities],
          ["date", "Date", dates],
          ["price", "Price", prices],
          ["sort", "Sort by", ["Upcoming", "Newly added"]],
        ] as const
      ).map(([key, title, options]) => (
        <div key={key} className="grid gap-2">
          <span className="font-semibold">{title}</span>
          <Pick
            label={title}
            value={draft[key]}
            options={options}
            change={(v) => patch({ [key]: v })}
          />
          {key === "date" && draft.date === "Custom dates" && (
            <div className="grid grid-cols-2 gap-2">
              <label>
                From
                <Input
                  required
                  type="date"
                  value={draft.from}
                  onChange={(e) => patch({ from: e.target.value })}
                />
              </label>
              <label>
                Through
                <Input
                  required
                  type="date"
                  min={draft.from}
                  value={draft.to}
                  onChange={(e) => patch({ to: e.target.value })}
                />
              </label>
            </div>
          )}
          {key === "price" && draft.price === "Price range" && (
            <div className="grid grid-cols-2 gap-2">
              <label>
                Minimum ₦
                <Input
                  type="number"
                  min="0"
                  value={draft.min}
                  onChange={(e) => patch({ min: e.target.value })}
                />
              </label>
              <label>
                Maximum ₦
                <Input
                  type="number"
                  min={draft.min || 0}
                  value={draft.max}
                  onChange={(e) => patch({ max: e.target.value })}
                />
              </label>
            </div>
          )}
        </div>
      ))}
      <div className="flex justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => set({ ...defaults, q: draft.q })}
        >
          Reset filters
        </Button>
        <Button type="submit">Apply filters</Button>
      </div>
    </form>
  );
}
