"use client";

// The map key that is also the filter (founder's choice, 30 Dec 2026). Each kind of place has the
// same shape here as its pins on the map (lib/pins.ts), with a word under it.
// Tap a shape: only those places show, on the map and in the list. Tap it again: everything shows.
import { groups, type Group } from "@/lib/places";
import { pinLook, shapePoints } from "@/lib/pins";

export function PinShape({ group, size = 18 }: { group: Group; size?: number }) {
  const { shape, colour } = pinLook[group];
  const pad = 2;
  const inner = size - pad * 2;
  return (
    <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {shape === "circle" ? (
        <circle cx={size / 2} cy={size / 2} r={inner / 2} fill={colour} stroke="#101B33" strokeWidth={1.75} />
      ) : (
        <polygon
          points={shapePoints(shape, inner).map(([x, y]) => `${x + pad},${y + pad}`).join(" ")}
          fill={colour}
          stroke="#101B33"
          strokeWidth={1.75}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function PlaceKey({ group, onGroup, className = "" }: { group: Group | null; onGroup: (g: Group | null) => void; className?: string }) {
  return (
    <div role="group" aria-label="Map key. Tap a kind of place to show only those" className={`flex rounded-3xl bg-page/95 p-1 shadow-lg ring-1 ring-line ${className}`}>
      {(Object.keys(groups) as Group[]).map((g) => {
        const on = group === g;
        const dim = group !== null && !on; // the others fade, so it's clear what is showing
        return (
          <button
            key={g}
            type="button"
            aria-pressed={on}
            aria-label={`${groups[g].label}${on ? ", showing only these. Tap to show all places" : ""}`}
            onClick={() => onGroup(on ? null : g)}
            className={`flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-xs font-semibold ${
              on ? "bg-surface-raised text-ink ring-2 ring-sunrise" : dim ? "text-muted opacity-60" : "text-ink"
            }`}
          >
            <PinShape group={g} size={22} />
            <span className="max-w-full truncate">{pinLook[g].short}</span>
          </button>
        );
      })}
    </div>
  );
}
