import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminActions } from "@/components/AdminActions";
import { AlertsToggle } from "@/components/AlertsToggle";
import { ADMIN, everyone } from "@/lib/access";
import { getPerson, readLog } from "@/lib/lock";
import { PASS_COOKIE, readPass } from "@/lib/pass";

export const metadata: Metadata = { title: "Access", robots: { index: false, follow: false } };

const when = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        timeZone: "Africa/Lagos",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

// Only the founder sees this: who has a code, which phone it's tied to, and what they've opened.
export default function Admin() {
  return (
    <Suspense fallback={<p className="px-5 py-8 text-muted">Loading…</p>}>
      <AdminBody />
    </Suspense>
  );
}

async function AdminBody() {
  const pass = await readPass((await cookies()).get(PASS_COOKIE)?.value);
  if (pass?.who !== ADMIN) notFound();

  const people = await Promise.all(
    everyone()
      .filter((who) => who !== ADMIN)
      .map(async (who) => ({ who, ...(await getPerson(who)) })),
  );
  const log = await readLog(150);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-5 py-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Access</h1>
        <p className="text-sm text-muted">
          A code works in one place at a time. Signing in somewhere new signs the old place out. A second
          move within 7 days pauses the person. The same network marker means the same internet connection
          (same Wi-Fi or data line); it shows no address or location.
        </p>
      </div>

      <AlertsToggle />

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-ink">People with a code</h2>
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.who} className="space-y-2 rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-ink">{p.who}</span>
                <span
                  className={
                    p.status === "paused"
                      ? "rounded-full border border-sunrise px-3 py-1 text-sm font-semibold text-sunrise-ink"
                      : "text-sm text-muted"
                  }
                >
                  {p.status === "paused" ? "Paused" : p.phone ? "Active" : "Code not used yet"}
                </span>
              </div>
              <p className="text-sm text-muted">
                {p.phone ? `Phone: ${p.device} · since ${when(p.since)}` : "No phone yet"} · last visit {when(p.last)}
              </p>
              {p.phone && <p className="text-sm text-muted">Network marker: {p.net}</p>}
              {p.lastMove && (
                <p className="text-sm text-muted">
                  Last move {when(p.lastMove)}, from {p.movedFrom}
                </p>
              )}
              {p.reason && (
                <p className="text-sm text-ink">
                  {p.reason}, {when(p.pausedAt)}
                </p>
              )}
              <AdminActions who={p.who} paused={p.status === "paused"} hasPhone={!!p.phone} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-ink">Activity (latest first)</h2>
        {log.length === 0 ? (
          <p className="text-muted">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {log.map((entry, i) => (
              <li key={i} className="py-2">
                <span className="font-semibold text-ink">{entry.who}</span>{" "}
                <span className="text-ink">{entry.kind === "visit" ? `opened ${entry.path}` : entry.kind}</span>
                <span className="block text-muted">
                  {when(entry.t)}
                  {entry.device ? ` · ${entry.device}` : ""}
                  {entry.net ? ` · network ${entry.net}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
