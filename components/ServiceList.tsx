"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { MapPinPlus, Navigation, Search } from "lucide-react";
import { categoryIcons } from "@/components/map/bits";
import { EarthMark } from "@/components/Notebook";
import { categories, placeLink, serviceCategories, usePlaces } from "@/lib/places";
import { searchPlaces } from "@/lib/search";

// Services by kind, under a directory board like a market's. Kinds with places get a section each;
// kinds nobody has listed yet are named once at the bottom, instead of a row of empty sections.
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

      {/* The market's directory board: every kind of service at a glance, with how many are
          listed. Tap one to jump down to it. Kinds nobody has listed yet stay on the board, dimmed,
          so students can see what is missing and add it. */}
      {typed ? null : (
        <nav aria-label="Directory of services" className="mt-6 rounded-3xl bg-surface p-3 ring-1 ring-line">
          <p className="flex items-center gap-3 px-2 pt-1 pb-3 font-display text-lg font-bold">
            <EarthMark className="w-6" /> Directory
          </p>
          <ul className="stagger grid grid-cols-3 gap-2">
            {serviceCategories.map((c, i) => {
              const Icon = categoryIcons[c];
              const count = services.filter((p) => p.category === c).length;
              const short = categories[c].split(/[:,]| and /)[0];
              const tile = (
                <>
                  <Icon aria-hidden size={24} className={count ? "text-sunrise-ink" : "text-muted"} />
                  <span className="mt-1.5 block text-sm leading-tight font-semibold">{short}</span>
                  <span className="block text-xs text-muted">{count ? `${count} listed` : "None yet"}</span>
                </>
              );
              return (
                <li key={c} style={{ "--i": i } as CSSProperties}>
                  <a
                    href={count ? `#${c}` : "#not-listed"}
                    className={`press flex min-h-24 flex-col items-center justify-center rounded-2xl px-1 py-3 text-center ${
                      count ? "bg-page" : "bg-page/40 opacity-75"
                    }`}
                  >
                    {tile}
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
            <EarthMark className="mb-3" />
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
        <section id="not-listed" className="mt-12 scroll-mt-6 rounded-3xl border border-dashed border-line p-5">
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
