import type { Metadata } from "next";
import { BuildNote, PageShell, TopicList } from "@/components/PageShell";

export const metadata: Metadata = { title: "Freshers' Centre" };

const topics = [
  "Understanding ESUT",
  "Faculties and departments",
  "Admission and clearance",
  "Registration",
  "Academic expectations",
  "Accommodation",
  "Campus facilities",
  "Food and everyday needs",
  "Getting around",
  "Important offices",
  "Advice from students who've been there",
];

export default function Freshers() {
  return (
    <PageShell title="Freshers' Centre" intro="The handbook seniors wish they'd had, written from real student experience.">
      <TopicList items={topics} />
      <BuildNote>
        Articles are being written from interviews with ESUT students. Each one will show the date it was last checked.
      </BuildNote>
    </PageShell>
  );
}
