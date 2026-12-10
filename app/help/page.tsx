import type { Metadata } from "next";
import { BuildNote, PageShell, TopicList } from "@/components/PageShell";

export const metadata: Metadata = { title: "Help desk" };

const topics = ["Academics", "Admission and clearance", "Accommodation", "Fees and payments", "Campus life"];

export default function Help() {
  return (
    <PageShell title="Help desk" intro="Quick answers to the questions every fresher asks.">
      <TopicList items={topics} />
      <BuildNote>
        You&apos;ll be able to search every answer, and ask your own question if it isn&apos;t covered yet.
      </BuildNote>
    </PageShell>
  );
}
