"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// The two buttons beside each person on /admin.
export function AdminActions({ who, paused, hasPhone }: { who: string; paused: boolean; hasPhone: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: "unpause" | "reset") {
    const question =
      action === "reset"
        ? `Forget ${who}'s phone? Their next sign-in becomes their one phone.`
        : `Un-pause ${who} on their own phone?`;
    if (!window.confirm(question)) return;
    setBusy(true);
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, who }),
    }).catch(() => {});
    setBusy(false);
    router.refresh();
  }

  if (!paused && !hasPhone) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {paused && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act("unpause")}
          className="rounded-lg bg-sunrise px-3 py-2 text-sm font-semibold text-on-sunrise disabled:opacity-60"
        >
          Un-pause
        </button>
      )}
      {hasPhone && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act("reset")}
          className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60"
        >
          Reset phone
        </button>
      )}
    </div>
  );
}
