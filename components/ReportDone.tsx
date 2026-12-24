"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// "Mark done" beside each map report on /admin.
export function ReportDone({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function finish() {
    if (!window.confirm("Mark this report done? Its photo will be deleted to save space.")) return;
    setBusy(true);
    await fetch("/api/report", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={finish}
      className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60"
    >
      Mark done
    </button>
  );
}
