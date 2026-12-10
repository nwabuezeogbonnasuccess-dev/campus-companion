import type { Metadata } from "next";
import { BuildNote, PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "Campus updates" };

export default function Updates() {
  return (
    <PageShell title="Campus updates" intro="Notices, deadlines and events that matter to students.">
      <BuildNote>
        Every update will show where it came from and when it was posted. This is an independent student project, so
        updates are not official university announcements.
      </BuildNote>
    </PageShell>
  );
}
