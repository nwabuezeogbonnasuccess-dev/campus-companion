import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { MyPlaces } from "@/components/MyPlaces";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "My places" };

export default function Page() {
  return (
    <PageShell
      title="My places"
      intro="Buildings you've named and spots you've added. They stay on this phone until you choose to share them."
      above={<BackLink href="/more" label="More" />}
    >
      <MyPlaces />
    </PageShell>
  );
}
