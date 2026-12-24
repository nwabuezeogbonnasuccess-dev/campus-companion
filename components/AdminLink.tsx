"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// On Settings: a link to /admin that only appears when the founder's code is the one signed in.
export function AdminLink() {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/admin", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { admin: false }))
      .then((data: { admin?: boolean }) => setAdmin(!!data.admin))
      .catch(() => {});
  }, []);

  if (!admin) return null;
  return (
    <Link
      href="/admin"
      className="block rounded-xl border border-line bg-surface p-4 text-ink focus-visible:outline-2 focus-visible:outline-sunrise"
    >
      <span className="block font-semibold">Admin</span>
      <span className="block text-sm text-muted">Who has a code, their phones, activity and alerts. Only you see this.</span>
    </Link>
  );
}
