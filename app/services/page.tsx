import type { Metadata } from "next";
import { BuildNote, PageShell, TopicList } from "@/components/PageShell";

export const metadata: Metadata = { title: "Services" };

const categories = [
  "Food",
  "Printing and photocopying",
  "Laundry",
  "Groceries and essentials",
  "Transport and keke points",
  "Cash: ATMs and POS",
  "Phone and laptop repairs",
];

export default function Services() {
  return (
    <PageShell title="Services" intro="Where to eat, print, wash clothes, get cash and get around, on campus and nearby.">
      <TopicList items={categories} />
      <BuildNote>Every listing will have its location on the map, opening hours and price range.</BuildNote>
    </PageShell>
  );
}
