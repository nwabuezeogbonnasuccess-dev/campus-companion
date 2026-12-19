import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { BuildNote, PageShell } from "@/components/PageShell";
import { appChanges, notices } from "@/content/updates";

export const metadata: Metadata = { title: "Campus updates" };

const day = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Updates() {
  return (
    <PageShell title="Campus updates" intro="Notices, deadlines and events that matter to students."
      above={<BackLink href="/more" label="More" />}
    >
      {notices.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {notices.map((n) => (
            <li key={n.date + n.title} className="py-5">
              <p className="text-sm text-muted">{day(n.date)}</p>
              <h2 className="mt-1 font-display text-xl font-bold">{n.title}</h2>
              <p className="mt-2 max-w-[60ch]">{n.text}</p>
              <p className="mt-2 text-sm text-muted">
                Source: {n.sourceUrl ? <a href={n.sourceUrl} className="underline">{n.source}</a> : n.source}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-lg">No campus notices yet.</p>
      )}
      <BuildNote>
        Every notice will show where it came from. This is an independent student project, so nothing here is an
        official university announcement.
      </BuildNote>

      <h2 className="mt-12 font-display text-xl font-bold">New in the app</h2>
      {appChanges.map((c) => (
        <section key={c.date} className="mt-5">
          <h3 className="text-muted">{day(c.date)}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-6 marker:text-sunrise">
            {c.changes.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      ))}
    </PageShell>
  );
}
