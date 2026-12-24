"use client";

import { useState } from "react";
import { ArrowLeft, Crosshair, LocateFixed, MapPinPlus, X } from "lucide-react";
import { categoryIcons, Row } from "@/components/map/bits";
import { formatDistance, metresBetween, type LngLat } from "@/lib/geo";
import { categories, recentIds, savedIds, type Category, type Place } from "@/lib/places";
import { departmentFound, searchPlaces } from "@/lib/search";

// Full-screen search. Used to find a place, and to choose where a walk starts from.
export function SearchPanel({
  places,
  me,
  start,
  choosingStart,
  onPick,
  onMe,
  onMap,
  onClose,
}: {
  places: Place[];
  me: LngLat | null;
  start: string; // words already typed, when another page sent us here
  choosingStart: boolean;
  onPick: (place: Place) => void;
  onMe: () => void;
  onMap: () => void; // point at the spot on the map instead
  onClose: () => void;
}) {
  const [query, setQuery] = useState(start);
  const [group, setGroup] = useState<Category | null>(null);
  const saved = savedIds.use();
  const recent = recentIds.use();

  const byId = (ids: string[]) => ids.flatMap((id) => places.find((p) => p.id === id) ?? []);
  const groups = (Object.keys(categories) as Category[]).filter((c) => places.some((p) => p.category === c));
  const pool = group ? places.filter((p) => p.category === group) : places;
  const typed = query.trim();
  const browsing = !typed && !group;
  // Nearest first. Search keeps this order between equally good matches.
  const nearest = me
    ? [...pool].sort((a, b) => metresBetween(me, [a.lng, a.lat]) - metresBetween(me, [b.lng, b.lat]))
    : pool;
  const results = searchPlaces(nearest, query);
  const savedPlaces = byId(saved);
  const recentPlaces = byId(recent).filter((p) => !saved.includes(p.id));

  // Under each name: what it is (a faculty says how many departments), and how far.
  const detail = (p: Place) => {
    const what = p.departments?.length ? `${p.departments.length} departments` : categories[p.category];
    return me ? `${what}, ${formatDistance(metresBetween(me, [p.lng, p.lat]))}` : what;
  };
  const list = (items: Place[]) => (
    <ul className="divide-y divide-line">
      {items.map((p) => {
        const found = typed ? departmentFound(p, typed) : null;
        return (
          <Row
            key={p.id}
            icon={categoryIcons[p.category]}
            title={p.name}
            hint={found ? `Department of ${found} is here` : undefined}
            detail={detail(p)}
            onClick={() => onPick(p)}
          />
        );
      })}
    </ul>
  );

  return (
    <section
      aria-label={choosingStart ? "Choose a starting point" : "Search the campus"}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="absolute inset-0 z-30 flex flex-col bg-page lg:top-4 lg:right-auto lg:bottom-4 lg:left-4 lg:w-96 lg:overflow-hidden lg:rounded-3xl lg:ring-1 lg:ring-line"
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed && results[0]) onPick(results[0]);
        }}
        className="flex items-center gap-1 border-b-2 border-line px-2 focus-within:border-sunrise pt-[max(0.5rem,env(safe-area-inset-top))] pb-2"
      >
        <button type="button" onClick={onClose} aria-label="Back to the map" className="grid size-12 place-items-center">
          <ArrowLeft aria-hidden size={22} />
        </button>
        <input
          autoFocus
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={choosingStart ? "Where are you starting from?" : "Search places"}
          placeholder={choosingStart ? "Where are you starting from?" : "Search places"}
          className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-lg text-ink placeholder:text-muted focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear"
            className="grid size-12 place-items-center text-muted"
          >
            <X aria-hidden size={20} />
          </button>
        ) : null}
      </form>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-8">
        {choosingStart && browsing ? (
          <ul className="divide-y divide-line border-b border-line">
            <Row icon={LocateFixed} title="My location" detail="Uses your phone's GPS" onClick={onMe} />
            <Row icon={Crosshair} title="Choose on the map" detail="Move the map to the spot" onClick={onMap} />
          </ul>
        ) : null}

        {groups.length > 1 ? (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]">
            {groups.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={group === c}
                onClick={() => setGroup(group === c ? null : c)}
                className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
                  group === c ? "bg-sunrise text-on-sunrise" : "bg-surface text-ink ring-1 ring-line"
                }`}
              >
                {categories[c]}
              </button>
            ))}
          </div>
        ) : null}

        {browsing && savedPlaces.length ? (
          <>
            <h2 className="mt-3 font-display text-lg font-bold">Saved</h2>
            {list(savedPlaces)}
          </>
        ) : null}
        {browsing && recentPlaces.length ? (
          <>
            <h2 className="mt-3 font-display text-lg font-bold">Recent</h2>
            {list(recentPlaces)}
          </>
        ) : null}

        {browsing ? <h2 className="mt-3 font-display text-lg font-bold">All places</h2> : null}
        {results.length ? (
          list(results)
        ) : (
          <p className="py-6 text-muted">
            {typed ? <>Nothing on our map matches &ldquo;{typed}&rdquo; yet. </> : null}
            We&apos;re still naming buildings. If you know this place, you can add it yourself.
          </p>
        )}

        {!choosingStart ? (
          <ul className="mt-4 border-t border-line">
            <Row icon={MapPinPlus} title="Point to a spot on the map" detail="Add a place there, or report a mistake" onClick={onMap} />
          </ul>
        ) : null}
      </div>
    </section>
  );
}
