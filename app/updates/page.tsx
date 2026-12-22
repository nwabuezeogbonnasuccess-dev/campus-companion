import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { appChanges, notices } from "@/content/updates";

export const metadata: Metadata = { title: "Campus updates" };

const day = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Updates() {
  return (
    <PageShell
      title="Campus updates"
      intro="Notices, deadlines and events that matter to students. Every one shows where it came from."
      above={<BackLink href="/more" label="More" />}
    >
      {notices.length ? (
        <ul className="space-y-3">
          {notices.map((n) => (
            <li key={n.date + n.title} className="rounded-3xl bg-surface p-5">
              <p className="text-sm font-semibold text-sunrise-ink">{day(n.date)}</p>
              <h2 className="mt-1 font-display text-2xl leading-tight font-bold">{n.title}</h2>
              <p className="mt-2 max-w-[60ch] text-lg">{n.text}</p>
              <p className="mt-3 text-sm text-muted">
                Source: {n.sourceUrl ? <a href={n.sourceUrl} className="underline">{n.source}</a> : n.source}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-line p-5">
          <p className="font-display text-2xl font-bold">No campus notices yet</p>
          <p className="mt-2 text-muted">
            When the session starts, deadlines and notices will appear here, each with its source. This is an
            independent student project, so nothing here is an official university announcement.
          </p>
        </div>
      )}

      <h2 className="mt-14 font-display text-2xl font-bold">New in the app</h2>
      <ol className="mt-5">
        {appChanges.map((c, i) => (
          <li key={c.date} className="relative flex gap-4 pb-8">
            {i < appChanges.length - 1 ? (
              <span aria-hidden className="absolute top-5 bottom-0 left-[0.4375rem] w-0.5 bg-line" />
            ) : null}
            <span aria-hidden className={`relative mt-1.5 size-4 shrink-0 rounded-full ${i === 0 ? "bg-sunrise" : "bg-line"}`} />
            <div>
              <h3 className="font-semibold text-muted">{day(c.date)}</h3>
              <ul className="mt-2 space-y-1.5 text-lg">
                {c.changes.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </PageShell>
  );
}
