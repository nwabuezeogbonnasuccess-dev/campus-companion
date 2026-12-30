"use client";

// Meet a friend, steps 2 and 3.
//   InviteSheet  the friend opens the link: "Ada wants to meet you at the Library".
//   useSharing   after "I'm coming", their phone reports its spot every few seconds until they arrive.
//   SharingBar   on the friend's screen while sharing, with Stop.
//   HostBar      on the sender's screen: waiting, then the friend's dot moving and minutes left.
import { useEffect, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { Navigation, Radio, Send, Users, X } from "lucide-react";
import { Button, Sheet } from "@/components/map/bits";
import { shareInvite } from "@/components/map/MeetPanel";
import { formatMinutes, metresBetween, type LngLat } from "@/lib/geo";
import { gps } from "@/lib/location";
import { checkMeet, endHostedMeet, hostedMeet, reportWalk, walkingMeet, type Invite } from "@/lib/meet-client";
import type { MeetState } from "@/lib/meet";
import { metresPerSecond, settings } from "@/lib/settings";

const EVERY_MS = 5000; // how often the walker reports in, and the sender checks
const CLOSE_M = 80; // "nearly there"
const ARRIVED_M = 25; // close enough to see each other

export function InviteSheet({ invite, onComing, onJustWay, onClose }: { invite: Invite; onComing: () => void; onJustWay: () => void; onClose: () => void }) {
  return (
    <Sheet label={`Meet ${invite.from}`} onClose={onClose}>
      <p className="flex items-center gap-2 font-semibold text-sunrise-ink">
        <Users aria-hidden size={18} /> Meet a friend
      </p>
      <h2 className="mt-1 pr-14 font-display text-2xl leading-tight font-bold">
        {invite.from} wants to meet you at {invite.spot}
      </h2>
      <div className="mt-5 grid gap-2">
        <Button look="main" onClick={onComing}>
          <Navigation aria-hidden size={18} /> I&apos;m coming
        </Button>
        <Button onClick={onJustWay}>Just show me the way</Button>
      </div>
      <p className="mt-4 text-sm text-muted">
        &ldquo;I&apos;m coming&rdquo; lets {invite.from} see your dot on the map while you walk there. It stops when you arrive or tap Stop, and is deleted after. &ldquo;Just show me the way&rdquo; shares nothing.
      </p>
    </Sheet>
  );
}

// The walker's side. Runs while walkingMeet holds a meet-up, even if they close and reopen the map.
export function useSharing(onArrived: (invite: Invite) => void) {
  const invite = walkingMeet.use();
  useEffect(() => {
    if (!invite) return;
    gps.start();
    let last = 0;
    let status: MeetState["status"] = "coming";
    const tell = () => {
      const { fix } = gps.get();
      if (!fix || Date.now() - last < EVERY_MS) return;
      last = Date.now();
      const left = metresBetween(fix.at, invite.at);
      // Paths wind, so the real walk is longer than the straight line: about a third more.
      const eta = (left * 1.3) / metresPerSecond[settings.get().pace];
      if (left <= ARRIVED_M) {
        void reportWalk(invite.id, "arrived");
        walkingMeet.set(null);
        onArrived(invite);
        return;
      }
      status = left <= CLOSE_M ? "close" : status;
      void reportWalk(invite.id, status, fix.at, eta);
    };
    tell();
    const stop = gps.subscribe(tell);
    const timer = window.setInterval(tell, EVERY_MS); // standing still sends no new fixes
    return () => {
      stop();
      window.clearInterval(timer);
    };
    // onArrived is a plain callback from the map; the loop depends only on the meet-up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite?.id]);
  return invite;
}

export function stopSharing() {
  const invite = walkingMeet.get();
  if (invite) void reportWalk(invite.id, "stopped");
  walkingMeet.set(null);
}

export function SharingBar({ invite }: { invite: Invite }) {
  return (
    <div role="status" className="flex min-h-12 items-center gap-3 rounded-full bg-sunrise py-1.5 pr-1.5 pl-4 font-semibold text-on-sunrise shadow-lg">
      <Radio aria-hidden size={18} className="shrink-0 motion-safe:animate-pulse" />
      <span className="min-w-0 flex-1 truncate">{invite.from} can see you coming</span>
      <button type="button" onClick={stopSharing} className="min-h-10 shrink-0 rounded-full bg-page px-4 text-ink">
        Stop
      </button>
    </div>
  );
}

// The sender's side: checks every few seconds while the map is open, and puts the friend's dot on the map.
export function HostBar({ map, makeMarker, onShow }: { map: MapLibreMap | null; makeMarker: ((className: string) => Marker) | null; onShow: (at: LngLat) => void }) {
  const meet = hostedMeet.use();
  const [state, setState] = useState<MeetState | null>(null);

  useEffect(() => {
    if (!meet) return;
    let gone = false;
    const look = async () => {
      if (document.hidden) return;
      const next = await checkMeet(meet.id).catch(() => undefined);
      if (gone || next === undefined) return;
      // The server forgot it (an hour passed, or it ended a while ago): the meet-up is over.
      if (next === null) return hostedMeet.set(null);
      setState(next);
    };
    void look();
    const timer = window.setInterval(look, EVERY_MS);
    return () => {
      gone = true;
      window.clearInterval(timer);
    };
  }, [meet]);

  const at = state?.status === "coming" || state?.status === "close" ? state.at : undefined;
  const [lng, lat] = at ?? [null, null];
  useEffect(() => {
    if (!map || !makeMarker || lng === null || lat === null) return;
    const dot = makeMarker("friend-dot").setLngLat([lng, lat]).addTo(map);
    return () => {
      dot.remove();
    };
  }, [map, makeMarker, lng, lat]);

  if (!meet) return null;
  const who = meet.friend || "Your friend";
  const line = !state || state.status === "waiting"
    ? `Waiting for ${who} to open the link`
    : state.status === "arrived"
      ? `${who} has arrived at ${meet.spot}`
      : state.status === "stopped"
        ? `${who} stopped sharing. They may still be coming`
        : `${who} is on the way${state.eta ? `, about ${formatMinutes(state.eta)}` : ""}`;
  const over = state?.status === "arrived" || state?.status === "stopped";

  return (
    <div role="status" className="rounded-3xl bg-surface p-3 pl-4 shadow-xl ring-1 ring-line">
      <div className="flex items-start gap-3">
        <Users aria-hidden size={20} className="mt-0.5 shrink-0 text-sunrise-ink" />
        <p className="min-w-0 flex-1 font-semibold">
          {line}
          <span className="block text-sm font-normal text-muted">Meeting at {meet.spot}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            void endHostedMeet(meet.id, meet.host);
            hostedMeet.set(null);
          }}
          aria-label={over ? "Close" : "End the meet-up"}
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-surface-raised"
        >
          <X aria-hidden size={20} />
        </button>
      </div>
      {!over ? (
        <div className="mt-2 flex gap-2">
          {at ? (
            <Button className="min-h-11 flex-1 px-3 text-sm" onClick={() => onShow(at)}>
              Show on map
            </Button>
          ) : (
            <Button className="min-h-11 flex-1 px-3 text-sm" onClick={() => void shareInvite(meet)}>
              <Send aria-hidden size={16} /> Send the link again
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
