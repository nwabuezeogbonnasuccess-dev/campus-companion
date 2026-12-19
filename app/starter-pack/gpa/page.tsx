import type { Metadata } from "next";
import { GpaCalculator } from "@/components/GpaCalculator";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "GPA calculator" };

export default function Page() {
  return (
    <PageShell title="GPA calculator" above={<BackLink href="/starter-pack" label="Academic starter pack" />}>
      <GpaCalculator />
    </PageShell>
  );
}
