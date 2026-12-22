"use client";

import { useState } from "react";

// The access-code box. After a right code, it goes on to the page the person first asked for.
export function UnlockForm() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "offline">("idle");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("checking");
    try {
      const response = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!response.ok) return setState("wrong");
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
      <p id="access-code-note" role="status" className="min-h-5 text-sm text-muted">
        {state === "wrong" && "That code didn't work. Check it and try again."}
        {state === "offline" && "No internet connection. Connect and try again."}
      </p>
      <button
        type="submit"
        disabled={state === "checking" || code.trim().length < 4}
        className="w-full rounded-xl bg-sunrise px-4 py-3 font-semibold text-on-sunrise disabled:opacity-60"
      >
        {state === "checking" ? "Checking…" : "Open the app"}
      </button>
    </form>
  );
}
