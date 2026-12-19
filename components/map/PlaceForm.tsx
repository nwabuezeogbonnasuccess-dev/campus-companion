"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, fieldClass, Sheet } from "@/components/map/bits";
import { categories, myPlaces, savedIds, type Category, type Place } from "@/lib/places";

// Name a building, or describe a spot. Saved only on this phone.
export function PlaceForm({
  place,
  onSaved,
  onClose,
}: {
  place: Place;
  onSaved: (place: Place | null) => void; // null = deleted
  onClose: () => void;
}) {
  const existing = place.source === "mine";
  const [confirming, setConfirming] = useState(false);

  function save(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const floors = Math.round(Number(text("floors")));
    if (!text("name")) return;
    const next: Place = {
      id: existing ? place.id : `my-${Date.now()}`,
      source: "mine",
      lng: place.lng,
      lat: place.lat,
      name: text("name"),
      category: text("category") as Category,
      ...(place.buildingId ? { buildingId: place.buildingId } : {}),
      ...(floors >= 1 ? { floors } : {}),
      ...(text("hours") ? { hours: text("hours") } : {}),
      ...(text("about") ? { about: text("about") } : {}),
    };
    myPlaces.set((old) => [next, ...old.filter((p) => p.id !== next.id)]);
    onSaved(next);
  }

  function remove() {
    if (!confirming) return setConfirming(true);
    myPlaces.set((old) => old.filter((p) => p.id !== place.id));
    savedIds.set((old) => old.filter((id) => id !== place.id));
    onSaved(null);
  }

  return (
    <Sheet label="Describe this place" onClose={onClose}>
      <h2 className="pr-14 font-display text-2xl font-bold">{existing ? "Edit place" : "Add a place"}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(new FormData(e.currentTarget));
        }}
        className="mt-4 grid gap-4"
      >
        <label className="font-semibold">
          Name
          <input
            name="name"
            required
            autoFocus
            maxLength={80}
            autoComplete="off"
            defaultValue={place.source === "unknown" ? "" : place.name}
            className={fieldClass}
          />
        </label>
        <label className="font-semibold">
          What kind of place?
          <select name="category" defaultValue={place.category} className={fieldClass}>
            {Object.entries(categories).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold">
            Floors
            <input
              name="floors"
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              defaultValue={place.floors}
              className={fieldClass}
            />
          </label>
          <label className="font-semibold">
            Opening hours
            <input name="hours" maxLength={80} defaultValue={place.hours} className={fieldClass} />
          </label>
        </div>
        <label className="font-semibold">
          Notes
          <textarea
            name="about"
            rows={3}
            maxLength={500}
            placeholder="What's here? Which door do you use?"
            defaultValue={place.about}
            className={fieldClass}
          />
        </label>
        <div className="flex gap-2">
          <Button look="main" type="submit" className="flex-1">
            Save place
          </Button>
          {existing ? (
            <Button onClick={remove}>
              <Trash2 aria-hidden size={18} /> {confirming ? "Tap again to delete" : "Delete"}
            </Button>
          ) : null}
        </div>
        <p className="text-sm text-muted">Saved only on this phone. To share it with our team, go to More, then My places.</p>
      </form>
    </Sheet>
  );
}
