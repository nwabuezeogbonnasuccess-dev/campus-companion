import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { SettingsForm } from "@/components/SettingsForm";
import { ThemeChooser } from "@/components/ThemeChooser";

export const metadata: Metadata = { title: "Settings" };

export default function Settings() {
  return (
    <PageShell title="Settings" above={<BackLink href="/more" label="More" />}>
      <ThemeChooser />
      <SettingsForm />
    </PageShell>
  );
}
