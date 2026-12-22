"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, MapPinPlus } from "lucide-react";
import { categoryIcons, fieldClass } from "@/components/map/bits";
import { categories, placeLink, serviceCategories, usePlaces } from "@/lib/places";
import { searchPlaces } from "@/lib/search";

export function ServiceList() {
  const places = usePlaces();
  const [query, setQuery] = useState("");
  const services = places.filter((p) => serviceCategories.includes(p.category));
  const found = searchPlaces(services, query);

  return (
    <>
      <label>
        <span className="sr-only">Search services</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search services"
          className={fieldClass}
        />
      </label>

      {query.trim() && !found.length ? (
        <p className="mt-6 text-muted">Nothing listed matches &ldquo;{query.trim()}&rdquo; yet.</p>
      ) : null}

      {serviceCategories.map((c) => {
        const Icon = categoryIcons[c];
        const list = found.filter((p) => p.category === c);
        if (query.trim() && !list.length) return null;
        return (
          <section key={c} className="mt-8">
            <h2 className="flex items-center gap-3 font-display text-xl font-bold">
              <Icon aria-hidden size={20} className="text-sunrise-ink" /> {categories[c]}
            </h2>
            {list.length ? (
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={placeLink(p)} className="flex min-h-16 items-center gap-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{p.name}</span>
                        <span className="block text-sm text-muted">
                          {[p.hours, p.price].filter(Boolean).join(", ") || "Hours and prices not confirmed yet"}
                        </span>
                      </span>
                      <ChevronRight aria-hidden size={20} className="text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-muted">None listed yet.</p>
            )}
          </section>
        );
      })}

      <Link
        href="/map#find="
        className="mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-5 font-semibold ring-1 ring-line"
      >
        <MapPinPlus aria-hidden size={18} /> Add one you know
      </Link>
    </>
  );
}
