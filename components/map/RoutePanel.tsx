"use client";

import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  MoveUpLeft,
  MoveUpRight,
  Navigation,
  Play,
  Undo2,
  Redo2,
  type LucideIcon,
} from "lucide-react";
import { Button, Sheet } from "@/components/map/bits";
import { formatDistance, formatMinutes } from "@/lib/geo";
import type { Route, Turn } from "@/lib/routing";
import { metresPerSecond, settings } from "@/lib/settings";

export const turnIcons: Record<Turn, LucideIcon> = {
  start: Navigation,
  straight: ArrowUp,
  "slight-left": MoveUpLeft,
  left: CornerUpLeft,
  "sharp-left": Undo2,
  "slight-right": MoveUpRight,
  right: CornerUpRight,
  "sharp-right": Redo2,
  arrive: Flag,
};

// Shown before walking: how far, how long, every step, and an honest warning.
export function RoutePanel({
  from,
  to,
  route,
  problem,
  canStart,
  onChangeStart,
  onStart,
  onPreview,
  onClose,
}: {
  from: string;
  to: string;
  route: Route | null;
  problem: string | null;
  canStart: boolean; // only when the walk begins where you are
  onChangeStart: () => void;
  onStart: () => void;
  onPreview: () => void;
  onClose: () => void;
}) {
  const pace = metresPerSecond[settings.use().pace];

  return (
    <Sheet label={`Directions to ${to}`} onClose={onClose}>
      <h2 className="pr-14 font-display text-2xl leading-tight font-bold">
        {route ? `${formatMinutes(route.metres / pace)} walk` : `Directions to ${to}`}
      </h2>
      {route ? (
        <p className="mt-1 text-muted">
          {formatDistance(route.metres)} to {to}
        </p>
      ) : null}

      <button
        type="button"
        onClick={onChangeStart}
        className="mt-4 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-surface px-4 text-left ring-1 ring-line"
      >
        <span className="min-w-0 truncate">
          <span className="text-muted">From </span>
          <span className="font-semibold">{from}</span>
        </span>
        <span className="shrink-0 font-semibold text-sunrise-ink">Change</span>
      </button>

      <div aria-live="polite">
        {problem ? <p className="mt-4">{problem}</p> : null}
        {!route && !problem ? <p className="mt-4 text-muted">Working out the way…</p> : null}
      </div>

      {route ? (
        <>
          <div className="mt-4 flex gap-2">
            {canStart ? (
              <Button look="main" className="flex-1" onClick={onStart}>
                <Navigation aria-hidden size={18} /> Start
              </Button>
            ) : null}
            <Button look={canStart ? "plain" : "main"} className="flex-1" onClick={onPreview}>
              <Play aria-hidden size={18} /> Preview walk
            </Button>
          </div>
          <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-sm text-muted">
            Draft route. It follows OpenStreetMap paths our team hasn&apos;t walked yet, so trust your eyes first.
            {route.before.length || route.after.length ? " The dotted parts aren't mapped." : ""}
          </p>
          <ol className="mt-4 divide-y divide-line">
            {route.steps.map((step, i) => {
              const Icon = turnIcons[step.turn];
              const next = route.steps[i + 1];
              return (
                <li key={`${step.at}${step.text}`} className="flex items-center gap-4 py-3">
                  <Icon aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
                  <span className="flex-1">{step.text}</span>
                  {next ? <span className="text-sm text-muted">{formatDistance(next.at - step.at)}</span> : null}
                </li>
              );
            })}
          </ol>
        </>
      ) : null}
    </Sheet>
  );
}
