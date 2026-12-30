"use client";

// The map's side menu: slides out from the left when ≡ is tapped, so the map screen itself only
// keeps search, the chips, "I'm lost" and "Show where I am" (founder, 30 Dec 2026: don't crowd one screen).
// A real <dialog> keeps the keyboard inside it while open, and Escape or a tap outside closes it.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, Box, ChevronDown, CircleHelp, Download, Flag, Footprints, Map as MapIcon, School, Square, Users, X, type LucideIcon } from "lucide-react";
import { HelpList } from "@/components/Welcome";
import { hasOfflineMap } from "@/lib/offline-map";

export function SideMenu({
  open,
  flat,
  meetNote,
  onLook,
  onMeet,
  onWalk,
  onSaved,
  onCentre,
  onReport,
  onClose,
}: {
  open: boolean;
  flat: boolean;
  meetNote: string | null; // "Waiting for Chidi" while a meet-up is on
  onLook: (flat: boolean) => void;
  onMeet: () => void;
  onWalk: () => void;
  onSaved: () => void;
  onCentre: () => void;
  onReport: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [offline, setOffline] = useState<boolean | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      hasOfflineMap().then(setOffline).catch(() => setOffline(false));
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Each choice closes the menu first, then does its thing on the map.
  const pick = (then: () => void) => () => {
    onClose();
    then();
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Map menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A tap on the dimmed map beside the menu lands on the dialog itself: close.
      onClick={(e) => e.target === dialog.current && onClose()}
      className="side-menu m-0 h-full max-h-none w-[min(20rem,86vw)] overflow-y-auto bg-page p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-page/60"
    >
      <div className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <h2 className="font-display text-xl font-bold">Map</h2>
        <button type="button" onClick={onClose} aria-label="Close the menu" className="grid size-12 place-items-center rounded-full text-muted active:bg-surface">
          <X aria-hidden size={22} />
        </button>
      </div>

      <div className="px-3 pb-8">
        <Item icon={Users} title="Meet a friend" detail={meetNote ?? "Send a spot, watch them come"} onClick={pick(onMeet)} strong />

        <div className="mx-2 my-3">
          <p id="look-label" className="mb-2 text-sm font-semibold text-muted">
            How the map looks
          </p>
          <div role="group" aria-labelledby="look-label" className="grid grid-cols-2 gap-1 rounded-full bg-surface p-1 ring-1 ring-line">
            <LookButton on={!flat} onClick={() => onLook(false)} icon={Box} label="3D" />
            <LookButton on={flat} onClick={() => onLook(true)} icon={Square} label="Flat" />
          </div>
        </div>

        <Item icon={Footprints} title="Walk around" detail="See campus at eye level" onClick={pick(onWalk)} />
        <Item icon={Bookmark} title="Saved places" detail="Places you saved and looked at" onClick={pick(onSaved)} />
        <Item icon={School} title="Back to campus centre" onClick={pick(onCentre)} />
        <Item icon={Flag} title="Report a mistake" detail="Point at the spot on the map" onClick={pick(onReport)} />

        <Fold icon={MapIcon} title="Map key">
          <Key flat={flat} />
        </Fold>
        <Fold icon={Download} title="Offline map" detail={offline === null ? undefined : offline ? "Saved on this phone" : "Not saved yet"}>
          <p className="text-muted">
            {offline
              ? "Campus is saved on this phone, so the map works with no data. It updates itself when you're online."
              : "The map saves itself the first time you open it with internet. Keep it open for a moment."}
          </p>
        </Fold>
        <Fold icon={CircleHelp} title="How it works">
          <HelpList />
        </Fold>
      </div>
    </dialog>
  );
}

function Item({ icon: Icon, title, detail, onClick, strong = false }: { icon: LucideIcon; title: string; detail?: string; onClick: () => void; strong?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-4 rounded-2xl px-2 py-2 text-left active:bg-surface">
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${strong ? "bg-sunrise text-on-sunrise" : "bg-surface text-sunrise-ink"}`}>
        <Icon aria-hidden size={18} />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        {detail ? <span className="block text-sm text-muted">{detail}</span> : null}
      </span>
    </button>
  );
}

function LookButton({ on, onClick, icon: Icon, label }: { on: boolean; onClick: () => void; icon: LucideIcon; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold ${on ? "bg-sunrise text-on-sunrise" : "text-ink"}`}
    >
      <Icon aria-hidden size={18} /> {label}
    </button>
  );
}

function Fold({ icon: Icon, title, detail, children }: { icon: LucideIcon; title: string; detail?: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-2xl px-2 py-2 active:bg-surface [&::-webkit-details-marker]:hidden">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sunrise-ink">
          <Icon aria-hidden size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          {detail ? <span className="block text-sm text-muted">{detail}</span> : null}
        </span>
        <ChevronDown aria-hidden size={18} className="text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="unfold px-2 pt-1 pb-3">{children}</div>
    </details>
  );
}

// What the marks on the map mean. Honest about what nobody has checked yet.
function Key({ flat }: { flat: boolean }) {
  const rows: [ReactNode, string][] = [
    [<Dot key="t" className={flat ? "bg-ink" : "bg-sunrise"} />, "A place our team added"],
    [<Dot key="o" className={flat ? "bg-sky" : "bg-ink"} />, "A place from OpenStreetMap"],
    [<Line key="p" className={flat ? "border-dashed border-sunrise-ink" : "border-solid border-haze"} />, "Footpath, not yet checked on foot"],
    [<Line key="r" className="border-solid border-sunrise" thick />, "Your route (a draft route)"],
    [<Line key="h" className="border-dotted border-sunrise" thick />, "No mapped path here: walk with care"],
  ];
  return (
    <ul className="space-y-2.5">
      {rows.map(([mark, text]) => (
        <li key={text} className="flex items-center gap-3">
          <span className="grid w-10 shrink-0 place-items-center">{mark}</span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}
const Dot = ({ className }: { className: string }) => <span aria-hidden className={`size-3.5 rounded-full ring-2 ring-page ${className}`} />;
const Line = ({ className, thick = false }: { className: string; thick?: boolean }) => (
  <span aria-hidden className={`w-9 ${thick ? "border-t-4" : "border-t-2"} ${className}`} />
);
