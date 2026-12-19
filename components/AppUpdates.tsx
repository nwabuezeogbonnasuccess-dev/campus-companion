"use client";

import { useEffect, useState } from "react";
import { keepInstallOffer } from "@/lib/install";

const QUIET_START_MS = 8000;

// Keeps an installed app up to date. Phones resume apps instead of reopening them, so without
// this a new version could wait for days. We check each time the student comes back. A new
// version found right at the start is shown at once; later, a button asks first, so that
// nobody loses their place in the middle of a walk.
export function AppUpdates() {
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    window.addEventListener("beforeinstallprompt", keepInstallOffer);
    const workers = navigator.serviceWorker;
    if (!workers) return () => window.removeEventListener("beforeinstallprompt", keepInstallOffer);

    const firstVisit = !workers.controller; // nothing older to replace
    let opened = Date.now();
    let touched = false;

    const onTouch = () => {
      touched = true;
    };
    const onReturn = () => {
      if (document.visibilityState !== "visible") return;
      opened = Date.now();
      touched = false;
      workers.getRegistration().then((r) => r?.update()).catch(() => {}); // offline: try next time
    };
    const onNewVersion = () => {
      if (firstVisit) return;
      if (!touched && Date.now() - opened < QUIET_START_MS) window.location.reload();
      else setWaiting(true);
    };

    window.addEventListener("pointerdown", onTouch);
    window.addEventListener("keydown", onTouch);
    document.addEventListener("visibilitychange", onReturn);
    workers.addEventListener("controllerchange", onNewVersion);
    return () => {
      window.removeEventListener("beforeinstallprompt", keepInstallOffer);
      window.removeEventListener("pointerdown", onTouch);
      window.removeEventListener("keydown", onTouch);
      document.removeEventListener("visibilitychange", onReturn);
      workers.removeEventListener("controllerchange", onNewVersion);
    };
  }, []);

  if (!waiting) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex items-center gap-3 rounded-2xl bg-surface-raised py-2 pr-2 pl-5 shadow-2xl ring-1 ring-line sm:left-auto sm:w-96 lg:bottom-4"
    >
      <p className="flex-1 font-semibold">A new version is ready</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-full bg-sunrise px-5 font-semibold text-on-sunrise"
      >
        Refresh
      </button>
    </div>
  );
}
