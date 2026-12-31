"use client";

// The signpost: how students pick which kind of place to show (founder's choice, 31 Dec 2026).
// Closed, it is one signboard saying what is showing ("All places"). Tapped, a post rises with
// one arrow board per kind of place, pointing left and right like the direction signs on campus.
// Tap a board: only those places show, on the map and in the list. "All places" brings them all back.
//
// Each board carries the same shape as that kind's pins on the map (lib/pins.ts), and its name:
// never colour alone. Boards are buttons at least 48 px tall. Escape or a tap outside closes it.
import { useEffect, useRef, useState } from "react";
import { ChevronUp, Signpost as SignIcon } from "lucide-react";
import { groups, type Group } from "@/lib/places";
import { pinLook, shapePoints } from "@/lib/pins";

export function PinShape({ group, size = 18 }: { group: Group; size?: number }) {
  const { shape, colour } = pinLook[group];
  const pad = 2;
  const inner = size - pad * 2;
  return (
    <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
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

// An arrow-shaped board. `to` is the way it points.
const BOARD = {
  right: "polygon(0 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 0 100%)",
  left: "polygon(16px 0, 100% 0, 100% 100%, 16px 100%, 0 50%)",
};

export function Signpost({ group, onGroup, className = "" }: { group: Group | null; onGroup: (g: Group | null) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);

  // Opening puts the keyboard on the first board; closing gives it back to the signboard.
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);

  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  const pick = (g: Group | null) => {
    onGroup(g);
    close();
  };
  const kinds = Object.keys(groups) as Group[];

  return (
    <div ref={box} className={`relative ${className}`} onKeyDown={(e) => e.key === "Escape" && open && close()}>
      {open ? (
        <div className="absolute bottom-full left-0 mb-2 w-[min(19rem,calc(100vw-1.5rem))]">
          {/* The post itself, standing up from the signboard below. */}
          <span aria-hidden className="absolute top-2 bottom-0 left-1/2 w-2 -translate-x-1/2 rounded-t-full bg-laterite" />
          <ul aria-label="Show only one kind of place" className="relative flex flex-col gap-2 py-1">
            {[null, ...kinds].map((g, i) => {
              const on = group === g;
              const to = i % 2 === 0 ? "right" : "left";
              return (
                <li key={g ?? "all"} className={`signpost-board flex ${to === "right" ? "justify-start pl-[calc(50%-0.25rem)]" : "justify-end pr-[calc(50%-0.25rem)]"}`} style={{ "--i": i } as React.CSSProperties}>
                  {/* The arrow shape is on the inside, so the keyboard's focus ring around the button stays visible. */}
                  <button ref={i === 0 ? first : undefined} type="button" aria-pressed={on} onClick={() => pick(g)} className="rounded-lg drop-shadow-lg">
                    <span
                      style={{ clipPath: BOARD[to] }}
                      className={`flex min-h-12 items-center gap-2 font-semibold ${to === "right" ? "pr-7 pl-3" : "pr-3 pl-7"} ${
                        on ? "bg-sunrise text-on-sunrise" : "bg-surface-raised text-ink"
                      }`}
                    >
                      {g ? <PinShape group={g} size={20} /> : null}
                      <span className="whitespace-nowrap">{g ? groups[g].label : "All places"}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-label={`Showing ${group ? `only ${groups[group].label.toLowerCase()}` : "all places"}. Change what the map shows`}
        onClick={() => setOpen(!open)}
        className="press rounded-lg drop-shadow-lg"
      >
        <span
          style={{ clipPath: BOARD.right }}
          className={`flex min-h-12 items-center gap-2 pr-8 pl-4 font-semibold ${group ? "bg-sunrise text-on-sunrise" : "bg-surface-raised text-ink"}`}
        >
          {group ? <PinShape group={group} size={20} /> : <SignIcon aria-hidden size={20} className="text-sunrise-ink" />}
          <span className="whitespace-nowrap">{group ? groups[group].label : "All places"}</span>
          <ChevronUp aria-hidden size={18} className={`transition-transform motion-reduce:transition-none ${open ? "" : "rotate-180"}`} />
        </span>
      </button>
    </div>
  );
}
