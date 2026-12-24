"use client";

import { useState } from "react";

// The access-code box and the one-phone agreement. After a right code, it goes on to the page the
// person first asked for.
export function UnlockForm() {
  const [code, setCode] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "paused" | "unavailable" | "offline">("idle");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("checking");
    try {
      const response = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, agreed }),
      });
      if (!response.ok) {
        const { why } = (await response.json().catch(() => ({}))) as { why?: string };
        return setState(why === "paused" ? "paused" : why === "unavailable" ? "unavailable" : "wrong");
      }
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch {
      setState("offline");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="access-code" className="block text-sm font-semibold text-ink">
        Access code
      </label>
      <input
        id="access-code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="ABCD-1234"
        aria-describedby="access-code-note"
        className="w-full rounded-xl border border-line bg-surface px-4 py-3 font-mono text-lg tracking-widest text-ink placeholder:text-muted focus:outline-2 focus:outline-sunrise"
      />
      <div className="space-y-2 rounded-xl border border-line bg-surface p-4 text-sm text-ink">
        <p className="font-semibold">Before you continue</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>This code is yours alone, for your own phone only.</li>
          <li>Using it on another phone or browser, or giving it to anyone, is off limits.</li>
          <li>If it&apos;s used anywhere else, Success is notified, and your access can be paused.</li>
          <li>
            The pages you open here are recorded, with your phone type and a scrambled marker of your internet
            connection. Nothing else: no location, contacts or messages.
          </li>
        </ul>
        <label className="flex items-start gap-3 pt-2 font-semibold">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-0.5 size-5 accent-sunrise"
          />
          I understand and agree.
        </label>
      </div>
      <p id="access-code-note" role="status" className="min-h-5 text-sm text-muted">
        {state === "wrong" && "That code didn't work. Check it and try again."}
        {state === "paused" && "Your access is paused. Message Success."}
        {state === "unavailable" && "The app can't check codes right now. Try again later."}
        {state === "offline" && "No internet connection. Connect and try again."}
      </p>
      <button
        type="submit"
        disabled={state === "checking" || code.trim().length < 4 || !agreed}
        className="w-full rounded-xl bg-sunrise px-4 py-3 font-semibold text-on-sunrise disabled:opacity-60"
      >
        {state === "checking" ? "Checking…" : "Open the app"}
      </button>
    </form>
  );
}
