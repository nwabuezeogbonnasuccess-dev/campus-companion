import type { Metadata } from "next";
import { AskForm } from "@/components/AskForm";
import { BackLink } from "@/components/GuidePage";
import { HelpSearch } from "@/components/HelpSearch";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "Help desk" };

export default function Help() {
  return (
    <PageShell
      title="Help desk"
      intro="Straight answers to what every fresher asks. If yours isn't here, ask us."
      above={<BackLink href="/more" label="More" />}
    >
      <HelpSearch />
      <div className="mt-12">
        <AskForm title="Didn't find it? Ask us" subject="Question" hint="What do you need to know?" />
      </div>
    </PageShell>
  );
}
