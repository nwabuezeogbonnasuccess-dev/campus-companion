import type { Metadata } from "next";
import { AskForm } from "@/components/AskForm";
import { HelpSearch } from "@/components/HelpSearch";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "Help desk" };

export default function Help() {
  return (
    <PageShell title="Help desk" intro="Quick answers to the questions every fresher asks.">
      <HelpSearch />
      <div className="mt-10">
        <AskForm title="Ask a question" subject="Question" hint="What do you need to know?" />
      </div>
    </PageShell>
  );
}
