"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { MapPinPlus, Navigation, Search } from "lucide-react";
import { categoryIcons } from "@/components/map/bits";
import { categories, placeLink, serviceCategories, usePlaces } from "@/lib/places";
import { searchPlaces } from "@/lib/search";

// Services by kind. Kinds with places come first, each with a jump chip at the top; kinds
// nobody has listed yet are named once at the bottom, instead of a row of empty sections.
export function ServiceList() {
  const places = usePlaces();
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const services = places.filter((p) => serviceCategories.includes(p.category));
  const found = searchPlaces(services, query);
  const listed = serviceCategories.filter((c) => found.some((p) => p.category === c));
  const empty = serviceCategories.filter((c) => !services.some((p) => p.category === c));

  return (
    <>
      <label className="flex min-h-14 items-center gap-3 rounded-full bg-surface px-5 ring-1 ring-line focus-within:ring-2 focus-within:ring-sunrise">
        <Search aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
        <span className="sr-only">Search services</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Food, textbooks, ATM..."
          className="min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted focus:outline-none"
        />
      </label>

      {typed ? null : (
        <nav aria-label="Jump to" className="-mx-5 mt-4 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
            {listed.map((c) => {
              const Icon = categoryIcons[c];
              return (
                <li key={c}>
                  <a
                    href={`#${c}`}
                    className="press flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-semibold whitespace-nowrap"
                  >
                    <Icon aria-hidden size={16} className="text-sunrise-ink" />
                    {categories[c].split(/[:,]| and /)[0]}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {typed && !found.length ? (
        <p className="mt-8 text-lg text-muted">Nothing listed matches &ldquo;{typed}&rdquo; yet.</p>
      ) : null}

      {listed.map((c) => {
        const Icon = categoryIcons[c];
        const list = found.filter((p) => p.category === c);
        return (
          <section key={c} id={c} className="mt-10 scroll-mt-6">
            <h2 className="flex items-center gap-3 font-display text-2xl font-bold">
              <span className="grid size-10 place-items-center rounded-2xl bg-sunrise/15 text-sunrise-ink">
                <Icon aria-hidden size={20} />
              </span>
              {categories[c]}
            </h2>
            <ul className="stagger mt-3 space-y-2">
              {list.map((p, i) => (
                <li key={p.id} style={{ "--i": i } as CSSProperties} className="flex items-center gap-2 rounded-2xl bg-surface p-2 pl-4">
                  <Link href={placeLink(p)} className="press min-w-0 flex-1 py-2">
                    <span className="block text-lg leading-tight font-semibold">{p.name}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {[p.hours, p.price].filter(Boolean).join(", ") || p.about || "Hours and prices not confirmed yet"}
                    </span>
                  </Link>
                  <Link
                    href={`/map#to=${encodeURIComponent(p.id)}`}
                    aria-label={`Directions to ${p.name}`}
                    className="press grid size-12 shrink-0 place-items-center rounded-full bg-sunrise text-on-sunrise"
                  >
                    <Navigation aria-hidden size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {!typed && empty.length ? (
        <section className="mt-12 rounded-3xl border border-dashed border-line p-5">
          <h2 className="font-display text-xl font-bold">Not listed yet</h2>
          <p className="mt-2 text-muted">
            {empty.map((c) => categories[c]).join(", ")}. If you know a good one, add it on the map.
          </p>
          <Link
            href="/map#find="
            className="press mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-5 font-semibold ring-1 ring-line"
          >
            <MapPinPlus aria-hidden size={18} /> Add one you know
          </Link>
        </section>
      ) : null}
    </>
  );
}
