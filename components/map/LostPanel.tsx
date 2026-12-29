"use client";

import { useEffect, useState } from "react";
import { DoorOpen, Navigation } from "lucide-react";
import { Button, categoryIcons, Row, Sheet } from "@/components/map/bits";
import { bearing, formatDistance, metresBetween, turnAngle, type LngLat } from "@/lib/geo";
import { gps, type Fix } from "@/lib/location";
import { placePoint, type Place } from "@/lib/places";

// "I'm lost": find the student, then name the closest places they can see around them,
// how far each is and which way, with one tap to get directions. It only uses places
// already on the map; it never guesses a building or a path.

type State =
  | { step: "finding" }
  | { step: "found"; fix: Fix }
  | { step: "problem"; message: string };

const HOW_MANY = 4;
const ROUGH_M = 40; // past this, the phone's position is too loose to trust a "closest building"

// Places a lost student can recognise: named ones that our team or OpenStreetMap know.
// Their own notes are fine too. Unnamed buildings and shared spots don't help.
function landmarks(places: Place[]): Place[] {
  return places.filter((p) => p.source !== "unknown" && p.source !== "shared" && p.name.trim() && p.category !== "gate");
}

// "to the north-east". Plain compass words, for phones without a compass.
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function compassWord(deg: number): string {
  return COMPASS[Math.round(deg / 45) % 8];
}

// With a compass we can say "ahead", "on your left"... which is far easier when you're lost.
function whichWay(from: LngLat, to: LngLat, facing: number | null): string {
  const toward = bearing(from, to);
  if (facing === null) return `to the ${compassWord(toward)}`;
  const turn = turnAngle(facing, toward);
  if (Math.abs(turn) <= 30) return "ahead of you";
  if (Math.abs(turn) >= 150) return "behind you";
  if (turn < 0) return Math.abs(turn) < 75 ? "ahead on your left" : "on your left";
  return turn < 75 ? "ahead on your right" : "on your right";
}

export function LostPanel({
  places,
  onArea,
  onFound,
  onShow,
  onDirections,
  onClose,
}: {
  places: Place[];
  onArea: (at: LngLat) => boolean; // true when this spot is on campus
  onFound: (at: LngLat) => void; // move the map to the student
  onShow: (place: Place) => void;
  onDirections: (place: Place) => void;
  onClose: () => void;
}) {
  const [state, setState] = useState<State>({ step: "finding" });
  const [facing, setFacing] = useState<number | null>(() => gps.get().facing);
  const [attempt, setAttempt] = useState(0); // goes up with each "Try again"

  // Ask for the position once when the panel opens.
  useEffect(() => {
    let gone = false;
    gps.first().then((fix) => {
      if (gone) return;
      if (!fix) {
        const denied = gps.get().status === "denied";
        return setState({
          step: "problem",
          message: denied
            ? "Location is turned off for this app, so I can't see where you are. Allow it in your browser's site settings, then try again."
            : "Your phone couldn't find where you are. Check that location is on, step out from under a roof if you can, and try again.",
        });
      }
      if (!onArea(fix.at)) {
        return setState({
          step: "problem",
          message: "You don't seem to be on campus right now, so this map can't help from where you are.",
        });
      }
      setState({ step: "found", fix });
      onFound(fix.at);
    });
    return () => {
      gone = true;
    };
    // Once when opened, and again after "Try again". onArea and onFound don't change what we ask.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // Keep "left" and "right" up to date as they turn on the spot.
  useEffect(() => gps.subscribe(() => setFacing(gps.get().facing)), []);

  if (state.step === "finding") {
    return (
      <Sheet label="I'm lost" onClose={onClose}>
        <h2 className="pr-12 font-display text-2xl font-bold">Don&apos;t worry, let&apos;s find you</h2>
        <p role="status" className="mt-2 animate-pulse text-muted">
          Looking for where you are…
        </p>
      </Sheet>
    );
  }

  if (state.step === "problem") {
    return (
      <Sheet label="I'm lost" onClose={onClose}>
        <h2 className="pr-12 font-display text-2xl font-bold">I can&apos;t see you yet</h2>
        <p className="mt-2">{state.message}</p>
        <p className="mt-3 text-muted">
          You can still search for where you&apos;re going, or ask someone nearby for the name of the building you&apos;re next to and search for it.
        </p>
        <Button look="main" className="mt-4 w-full" onClick={() => {
            setState({ step: "finding" });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </Sheet>
    );
  }

  const at = state.fix.at;
  const rough = state.fix.accuracy > ROUGH_M;
  const near = landmarks(places)
    .map((place) => ({ place, metres: metresBetween(at, placePoint(place)) }))
    .sort((a, b) => a.metres - b.metres)
    .slice(0, HOW_MANY);
  const gate = places
    .filter((p) => p.category === "gate")
    .map((place) => ({ place, metres: metresBetween(at, placePoint(place)) }))
    .sort((a, b) => a.metres - b.metres)[0];
  const first = near[0];

  return (
    <Sheet label="I'm lost" onClose={onClose}>
      <h2 className="pr-12 font-display text-2xl font-bold">Found you</h2>
      {first ? (
        <p className="mt-2 text-lg">
          The closest place I know is <strong>{first.place.name}</strong>, about {formatDistance(first.metres)}{" "}
          {whichWay(at, placePoint(first.place), facing)}.
        </p>
      ) : (
        <p className="mt-2">I don&apos;t know any named places near you yet.</p>
      )}
      {rough ? (
        <p className="mt-2 rounded-2xl bg-surface px-4 py-3 text-sm">
          Your phone&apos;s location could be off by about {formatDistance(state.fix.accuracy)}, so look at the names on the buildings around you too.
        </p>
      ) : null}

      {near.length > 1 ? (
        <>
          <h3 className="mt-5 font-semibold">Other places around you</h3>
          <ul className="mt-1 divide-y divide-line">
            {near.slice(1).map(({ place, metres }) => (
              <Row
                key={place.id}
                icon={categoryIcons[place.category]}
                title={place.name}
                detail={`${formatDistance(metres)} ${whichWay(at, placePoint(place), facing)}`}
                onClick={() => onShow(place)}
              />
            ))}
          </ul>
        </>
      ) : null}

      <div className="mt-5 flex flex-col gap-2">
        {first ? (
          <Button look="main" onClick={() => onDirections(first.place)}>
            <Navigation aria-hidden size={18} /> Walk me to {first.place.name}
          </Button>
        ) : null}
        {gate ? (
          <Button onClick={() => onDirections(gate.place)}>
            <DoorOpen aria-hidden size={18} /> Way out: {gate.place.name} ({formatDistance(gate.metres)})
          </Button>
        ) : null}
      </div>

      {/* Honest: the map's positions come from OpenStreetMap until our team walks them. */}
      <p className="mt-4 text-sm text-muted">Draft map: these spots haven&apos;t all been checked on foot yet.</p>
    </Sheet>
  );
}
