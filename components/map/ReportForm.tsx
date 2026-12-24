"use client";

import { useState } from "react";
import { Camera, Check, X } from "lucide-react";
import { Button, fieldClass, Sheet } from "@/components/map/bits";
import type { LngLat } from "@/lib/geo";

// Tell the team something on the map is wrong. Sent to the founder, who checks it on foot.
const KINDS = [
  ["path", "A path or road is wrong"],
  ["building", "A building or its name is wrong"],
  ["missing", "Something is missing"],
  ["other", "Something else"],
] as const;

// Phone photos are several MB and carry the phone's location inside them. Drawing the photo again
// on a canvas makes a small JPEG (about 150-300 KB) and leaves that hidden information behind.
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function ReportForm({
  at,
  placeId,
  placeName,
  onClose,
}: {
  at: LngLat;
  placeId?: string;
  placeName?: string;
  onClose: () => void;
}) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [state, setState] = useState<"writing" | "sending" | "sent" | "failed">("writing");
  const [photoProblem, setPhotoProblem] = useState(false);

  async function pick(file: File | undefined) {
    setPhotoProblem(false);
    if (!file) return;
    try {
      setPhoto(await shrink(file));
    } catch {
      setPhotoProblem(true);
    }
  }

  async function send(form: FormData) {
    const text = String(form.get("text") ?? "").trim();
    if (!text) return;
    setState("sending");
    const response = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: form.get("kind"), text, at, placeId, placeName, photo: photo ?? undefined }),
    }).catch(() => null);
    setState(response?.ok ? "sent" : "failed");
  }

  if (state === "sent") {
    return (
      <Sheet label="Report sent" onClose={onClose}>
        <h2 className="pr-14 font-display text-2xl font-bold">Thanks, it&apos;s sent</h2>
        <p className="mt-3">
          Success will check it. If it&apos;s right, the map gets fixed for everyone.
        </p>
        <Button look="main" className="mt-5 w-full" onClick={onClose}>
          <Check aria-hidden size={18} /> Done
        </Button>
      </Sheet>
    );
  }

  return (
    <Sheet label="Report a mistake" onClose={onClose}>
      <h2 className="pr-14 font-display text-2xl font-bold">Report a mistake</h2>
      <p className="mt-1.5 text-muted">{placeName ? `At ${placeName}` : "At the spot you picked on the map"}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(new FormData(e.currentTarget));
        }}
        className="mt-4 grid gap-4"
      >
        <fieldset className="grid gap-1">
          <legend className="font-semibold">What&apos;s wrong?</legend>
          {KINDS.map(([value, label], i) => (
            <label key={value} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="kind" value={value} defaultChecked={i === 0} className="size-5 accent-sunrise" />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="font-semibold">
          What&apos;s really there?
          <textarea
            name="text"
            required
            rows={3}
            maxLength={600}
            placeholder="For example: this path is blocked by a fence, people go round by the tanks."
            className={fieldClass}
          />
        </label>

        <div>
          {photo ? (
            <div className="flex items-center gap-3">
              {/* A preview of the photo already shrunk on this phone. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="Your photo" className="size-20 rounded-xl object-cover" />
              <Button onClick={() => setPhoto(null)}>
                <X aria-hidden size={18} /> Remove photo
              </Button>
            </div>
          ) : (
            <label className="press inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-surface px-5 font-semibold ring-1 ring-line focus-within:ring-2 focus-within:ring-sunrise">
              <Camera aria-hidden size={18} /> Add a photo (optional)
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
            </label>
          )}
          {photoProblem ? <p className="mt-2 text-sm text-sunrise-ink">That photo couldn&apos;t be opened. Try another.</p> : null}
        </div>

        <Button look="main" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send report"}
        </Button>
        {state === "failed" ? (
          <p role="alert" className="text-sm text-sunrise-ink">
            It didn&apos;t send. Check your connection and try again.
          </p>
        ) : null}
        <p className="text-sm text-muted">
          Sent to Success with your name, the spot on the map and the photo. The photo is made smaller first, and
          the location hidden inside it is removed.
        </p>
      </form>
    </Sheet>
  );
}
