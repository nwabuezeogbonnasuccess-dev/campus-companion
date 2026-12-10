import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "You're offline",
};

// Shown when there is no internet and the page you asked for isn't saved yet.
export default function Offline() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-16">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">You&apos;re offline</h1>
      <p className="mt-4 text-lg text-muted">
        This page hasn&apos;t been saved on your phone yet. Pages you&apos;ve already opened still work. Connect to
        the internet to load this one.
      </p>
    </main>
  );
}
