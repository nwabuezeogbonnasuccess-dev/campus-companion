"use client";

import { useState } from "react";
import { Bookmark, Flag, Lightbulb, Navigation, Pencil, Rotate3d, Share2 } from "lucide-react";
import { Button, categoryIcons, Sheet } from "@/components/map/bits";
import { formatDistance, metresBetween, type LngLat } from "@/lib/geo";
import { categories, shareLink, placePoint, savedIds, toggleSaved, type Place } from "@/lib/places";

// Says plainly how far the information can be trusted.
function trust(p: Place): string {
  if (p.source === "unknown") return "Nobody has named this building yet. Do you know it?";
  if (p.source === "mine") return "Your own note, saved only on this phone.";
  if (p.source === "shared") return "Someone shared this spot with you. Our team hasn't checked it.";
  if (p.checked) {
    const date = new Date(`${p.checked}T12:00:00`);
    return `Checked on foot by our team, ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`;
  }
  return p.source === "osm" ? "From OpenStreetMap. Our team hasn't checked it yet." : "Not checked on foot yet.";
}

export function PlaceSheet({
  place,
  me,
  onDirections,
  onLookAround,
  onEdit,
  onReport,
  onClose,
}: {
  place: Place;
  me: LngLat | null;
  onDirections: () => void;
  onLookAround?: () => void; // only for buildings we have built in 3D
  onEdit: () => void;
  onReport: () => void;
  onClose: () => void;
}) {
  const saved = savedIds.use().includes(place.id);
  const [copied, setCopied] = useState(false);
  const Icon = categoryIcons[place.category];
  const listed = place.source !== "unknown" && place.source !== "shared";

  const facts: [string, string | number | undefined][] = [
    ["Floors", place.floors],
    ["Open", place.hours],
    ["Price", place.price],
    ["Phone", place.phone],
    ["Also called", place.otherNames?.join(", ")],
  ];
  const known = facts.filter(([, value]) => value);

  async function share() {
    const url = window.location.origin + shareLink(place);
    try {
      if (navigator.share) {
        await navigator.share({ title: place.name, text: `${place.name}, ESUT Agbani`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // They closed the share menu: nothing to do.
    }
  }

  return (
    <Sheet label={place.name} onClose={onClose}>
      <h2 className="pr-14 font-display text-2xl leading-tight font-bold">{place.name}</h2>
      <p className="mt-1.5 flex items-center gap-2 text-muted">
        <Icon aria-hidden size={16} />
        {categories[place.category]}
        {me ? `, ${formatDistance(metresBetween(me, placePoint(place)))} away` : null}
      </p>
      {place.partOf ? <p className="mt-1 text-sm text-muted">Part of {place.partOf}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button look="main" className="px-4" onClick={onDirections}>
          <Navigation aria-hidden size={18} /> Directions
        </Button>
        {onLookAround ? (
          <Button className="px-4" onClick={onLookAround}>
            <Rotate3d aria-hidden size={18} /> Look around
          </Button>
        ) : null}
        {listed ? (
          <>
            <Button className="px-4" onClick={() => toggleSaved(place.id)} aria-pressed={saved}>
              <Bookmark aria-hidden size={18} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Save"}
            </Button>
            <Button className="px-4" onClick={share}>
              <Share2 aria-hidden size={18} /> {copied ? "Link copied" : "Share"}
            </Button>
          </>
        ) : null}
        {place.source === "mine" ? (
          <Button onClick={onEdit}>
            <Pencil aria-hidden size={18} /> Edit
          </Button>
        ) : null}
        {!listed ? (
          <Button onClick={onEdit}>
            <Pencil aria-hidden size={18} /> {place.source === "unknown" ? "Name this building" : "Add to my places"}
          </Button>
        ) : null}
      </div>

      {place.about ? <p className="mt-5 whitespace-pre-line">{place.about}</p> : null}
      {place.tips?.length ? (
        <section aria-labelledby={`${place.id}-tips`} className="mt-6">
          <h3 id={`${place.id}-tips`} className="font-display text-lg font-semibold">
            Good to know
          </h3>
          <ul className="mt-3 space-y-2">
            {place.tips.map((tip) => (
              <li key={tip} className="flex gap-3 rounded-2xl bg-surface px-4 py-3">
                <Lightbulb aria-hidden size={18} className="mt-0.5 shrink-0 text-sunrise-ink" />
                {tip}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {place.departments?.length ? (
        <section aria-labelledby={`${place.id}-departments`} className="mt-6">
          <h3 id={`${place.id}-departments`} className="flex items-baseline gap-2 font-display text-lg font-semibold">
            Departments
            <span className="rounded-full bg-surface px-2.5 py-0.5 font-sans text-sm font-semibold text-sunrise-ink">
              {place.departments.length}
            </span>
          </h3>
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface px-4">
            {place.departments.map((name) => (
              <li key={name} className="flex items-center gap-3 py-2.5">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-sunrise" />
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">From ESUT&apos;s website, esut.edu.ng.</p>
        </section>
      ) : null}
      {known.length ? (
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {known.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="mt-5 text-sm text-muted">{trust(place)}</p>
      {place.source !== "mine" ? (
        <Button className="mt-4 px-4" onClick={onReport}>
          <Flag aria-hidden size={18} /> Report a mistake
        </Button>
      ) : null}
    </Sheet>
  );
}
