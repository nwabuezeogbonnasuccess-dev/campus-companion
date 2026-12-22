import type { Metadata } from "next";
import { UnlockForm } from "@/components/UnlockForm";
import { LogoMark } from "@/components/LogoMark";

export const metadata: Metadata = { title: "Private preview", robots: { index: false, follow: false } };

export default function Unlock() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 py-12">
      <LogoMark size={56} />
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Private preview</h1>
        <p className="text-muted">This app isn&apos;t public yet. Type the access code you were given.</p>
      </div>
      <UnlockForm />
    </div>
  );
}
