import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ThemeChooser } from "@/components/ThemeChooser";

export const metadata: Metadata = { title: "Settings" };

export default function Settings() {
  return (
    <PageShell title="Settings">
      <ThemeChooser />
    </PageShell>
  );
}
