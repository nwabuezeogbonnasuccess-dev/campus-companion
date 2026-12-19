import type { Metadata } from "next";
import { Checklist } from "@/components/Checklist";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "First-weeks checklist" };

export default function Page() {
  return (
    <PageShell
      title="First-weeks checklist"
      intro="General things that help at any university. ESUT's own steps will be added once we've confirmed them."
      above={<BackLink href="/freshers" label="Freshers' Centre" />}
    >
      <Checklist />
    </PageShell>
  );
}
