"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Copy, MapPinPlus } from "lucide-react";
import { Button, categoryIcons } from "@/components/map/bits";
import { categories, myPlaces, placeLink, type Place } from "@/lib/places";

// The text our team pastes into content/places.ts. Deliberately has no `checked` date:
// someone on the team adds that after confirming the place on foot.
function forTeam(list: Place[]): string {
  return list.map((p) => JSON.stringify({ ...p, source: "team" })).join(",\n") + ",";
}

export function MyPlaces() {
  const list = myPlaces.use();
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(forTeam(list));
      setMessage("Copied. Paste it into a message to the team.");
    } catch {
      setMessage("Your phone blocked copying. Try again after tapping the page.");
    }
  }

  if (!list.length) {
    return (
      <>
        <div className="rounded-3xl border border-dashed border-line p-5">
          <p className="font-display text-2xl font-bold">Nothing here yet</p>
          <p className="mt-2 text-lg text-muted">
            Tap any building on the map to name it, or save a spot like your hostel or your favourite place to eat.
          </p>
        </div>
        <Link
          href="/map"
          className="press mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-sunrise px-5 font-semibold text-on-sunrise"
        >
          <MapPinPlus aria-hidden size={18} /> Open the map
        </Link>
      </>
    );
  }

  return (
    <>
      <ul className="space-y-2">
        {list.map((p) => {
          const Icon = categoryIcons[p.category];
          return (
            <li key={p.id}>
              <Link href={placeLink(p)} className="press flex min-h-16 items-center gap-4 rounded-2xl bg-surface px-4 py-3">
                <Icon aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block text-sm text-muted">
                    {categories[p.category]}
                    {p.floors ? `, ${p.floors} ${p.floors === 1 ? "floor" : "floors"}` : ""}
                  </span>
                </span>
                <ChevronRight aria-hidden size={20} className="text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
      <Button className="mt-6" onClick={copy}>
        <Copy aria-hidden size={18} /> Copy for the team
      </Button>
      <p role="status" className="mt-3 text-muted">
        {message || "Sharing them helps every student find their way."}
      </p>
    </>
  );
}
