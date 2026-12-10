import type { Metadata } from "next";
import { BuildNote, PageShell, TopicList } from "@/components/PageShell";

export const metadata: Metadata = { title: "Academic starter pack" };

const topics = [
  "How grading and CGPA work",
  "Course registration, step by step",
  "Carry-overs and resits",
  "Timetables and lecture halls",
  "Exam rules",
  "ESUT words and abbreviations, explained",
];

export default function StarterPack() {
  return (
    <PageShell title="Academic starter pack" intro="What every fresher needs to know about how academics work at ESUT.">
      <TopicList items={topics} />
      <BuildNote>Each guide will be checked with students and departments before it goes live.</BuildNote>
    </PageShell>
  );
}
