import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { Timetable } from "@/components/Timetable";

export const metadata: Metadata = { title: "My timetable" };

export default function Page() {
  return (
    <PageShell title="My timetable" above={<BackLink href="/starter-pack" label="Academic starter pack" />}>
      <Timetable />
    </PageShell>
  );
}
