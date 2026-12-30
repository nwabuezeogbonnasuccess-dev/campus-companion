"use client";

// Meet a friend, step 1 (the sender): your name, who you're meeting, and where. Then the phone's own
// share menu (WhatsApp, SMS…) sends the link. Names stay in the link and on this phone only.
import { useState } from "react";
import { Crosshair, Landmark, MapPin, Send } from "lucide-react";
import { Button, categoryIcons, fieldClass, Row, Sheet } from "@/components/map/bits";
import { metresBetween, type LngLat } from "@/lib/geo";
import { gps } from "@/lib/location";
import { alertAddress, hostedMeet, inviteLink, startMeet, type Invite } from "@/lib/meet-client";
import { categories, placePoint, type Place } from "@/lib/places";
import { searchPlaces } from "@/lib/search";
import { createStore } from "@/lib/store";

export type Spot = { name: string; at: LngLat; placeId?: string };

// Remembered on this phone so the next invite is quicker. Never sent anywhere.
const myName = createStore<string>("meet-my-name", "");
// Kept while the sender points at a spot on the map, then cleared when the invite is sent.
const friendDraft = createStore<string>("meet-friend-draft", "");

export function MeetPanel({
  places,
  spot,
  onSpot,
  onPickOnMap,
  onSent,
  onClose,
  onArea,
}: {
  places: Place[];
  spot: Spot | null;
  onSpot: (spot: Spot) => void;
  onPickOnMap: () => void;
  onSent: () => void;
  onClose: () => void;
  onArea: (at: LngLat) => boolean; // is this spot on campus?
}) {
  const saved = myName.use();
  const [name, setName] = useState(saved);
  const friend = friendDraft.use();
  const setFriend = (v: string) => friendDraft.set(v);
  const [query, setQuery] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const found = query.trim() ? searchPlaces(places, query).slice(0, 5) : [];
  const choosePlace = (p: Place) => {
    onSpot({ name: p.name, at: placePoint(p), placeId: p.source === "team" || p.source === "osm" ? p.id : undefined });
    setQuery("");
  };

  // A spot both of you can find: the named place nearest to where you stand.
  async function nearestLandmark() {
    setProblem(null);
    const fix = await gps.first();
    if (!fix) return setProblem("Your phone couldn't find where you are. Choose a place instead.");
    if (!onArea(fix.at)) return setProblem("You're not on campus right now. Choose a place instead.");
    const known = places.filter((p) => p.source === "team" && p.category !== "other");
    const near = known.sort((a, b) => metresBetween(fix.at, placePoint(a)) - metresBetween(fix.at, placePoint(b)))[0];
    if (near) choosePlace(near);
  }

  async function send() {
    const from = name.trim();
    if (!from) return setProblem("Add your name, so your friend knows who it is.");
    if (!spot) return setProblem("Choose where to meet.");
    setProblem(null);
    setBusy(true);
    myName.set(from);
    try {
      const { id, host } = await startMeet(await alertAddress());
      const invite: Invite = { id, from, spot: spot.name, at: spot.at, placeId: spot.placeId };
      hostedMeet.set({ ...invite, host, friend: friend.trim().slice(0, 40), started: Date.now() });
      friendDraft.set("");
      await shareInvite(invite);
      onSent();
    } catch {
      setProblem("The invite couldn't be made. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet label="Meet a friend" onClose={onClose}>
      <h2 className="pr-14 font-display text-2xl font-bold">Meet a friend</h2>
      <p className="mt-1 text-muted">Send a meeting spot. If your friend taps &ldquo;I&apos;m coming&rdquo;, you&apos;ll see them walk to you.</p>

      <label className="mt-5 block font-semibold">
        Your name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="So your friend knows it's you" className={fieldClass} />
      </label>
      <label className="mt-4 block font-semibold">
        Who are you meeting? <span className="font-normal text-muted">(optional, stays on your phone)</span>
        <input value={friend} onChange={(e) => setFriend(e.target.value)} maxLength={40} placeholder="Their name" className={fieldClass} />
      </label>

      <p className="mt-5 font-semibold">Where to meet</p>
      {spot ? (
        <p className="mt-2 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-sunrise">
          <MapPin aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
          <span className="min-w-0 flex-1 font-semibold">{spot.name}</span>
        </p>
      ) : null}
      <label className="mt-2 block">
        <span className="sr-only">Search for a meeting place</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={spot ? "Choose another place" : "Search a place, like Library"} className={fieldClass} />
      </label>
      {found.length ? (
        <ul className="divide-y divide-line">
          {found.map((p) => (
            <Row key={p.id} icon={categoryIcons[p.category]} title={p.name} detail={categories[p.category]} onClick={() => choosePlace(p)} />
          ))}
        </ul>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button onClick={() => void nearestLandmark()}>
          <Landmark aria-hidden size={18} /> Landmark near me
        </Button>
        <Button onClick={onPickOnMap}>
          <Crosshair aria-hidden size={18} /> Point on the map
        </Button>
      </div>

      <p aria-live="polite" className="mt-3 min-h-6 font-semibold text-sunrise-ink">
        {problem}
      </p>
      <Button look="main" className="mt-1 w-full" onClick={() => void send()} disabled={busy}>
        <Send aria-hidden size={18} /> {busy ? "Making the invite…" : "Send the invite"}
      </Button>
      <p className="mt-3 text-sm text-muted">
        Your name and the spot go only inside the link. Your friend&apos;s dot shows only if they tap &ldquo;I&apos;m coming&rdquo;, and it&apos;s deleted when you meet, or after an hour.
      </p>
    </Sheet>
  );
}

// The phone's own share menu, or copy the link where there is none.
export async function shareInvite(invite: Invite) {
  const url = inviteLink(invite);
  const text = `${invite.from} wants to meet you at ${invite.spot}. Tap to get walked there:`;
  try {
    if (navigator.share) await navigator.share({ title: `Meet ${invite.from}`, text, url });
    else await navigator.clipboard.writeText(`${text} ${url}`);
  } catch {
    // They closed the share menu. The meet-up is still on: "Send the link again" is on the map.
  }
}
