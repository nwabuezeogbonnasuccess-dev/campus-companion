"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Notes each page the person opens in the founder's activity log (see lib/lock.ts).
export function VisitLog() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/unlock")) return;
    fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
      keepalive: true,
    }).catch(() => {});
  }, [path]);
  return null;
}
