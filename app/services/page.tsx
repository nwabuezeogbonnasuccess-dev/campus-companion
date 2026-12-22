import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ServiceList } from "@/components/ServiceList";

export const metadata: Metadata = { title: "Services" };

export default function Services() {
  return (
    <PageShell title="Services" intro="Where to eat, buy textbooks, print, wash clothes, get cash and get around, on campus and nearby.">
      <ServiceList />
    </PageShell>
  );
}
