"use client";

import { useEffect, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

// Push services want the public key as bytes.
function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

// On /admin: turns this phone's access alerts on or off.
export function AlertsToggle() {
  const [state, setState] = useState<"checking" | "off" | "on" | "busy" | "blocked" | "unsupported" | "needs-install">(
    "checking",
  );

  useEffect(() => {
    (async () => {
      if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        const iPhone = /iPhone|iPad/.test(navigator.userAgent);
        return setState(iPhone ? "needs-install" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("blocked");
      const registration = await navigator.serviceWorker.getRegistration();
      const existing = await registration?.pushManager.getSubscription();
      setState(existing ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setState("busy");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("blocked");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(KEY),
      });
      const response = await fetch("/api/admin/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      setState(response.ok ? "on" : "off");
    } catch {
      setState("off");
    }
  }

  async function turnOff() {
    setState("busy");
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/admin/alerts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch(() => {});
      await subscription.unsubscribe().catch(() => {});
    }
    setState("off");
  }

  const note = {
    checking: "Checking this phone…",
    busy: "One moment…",
    on: "This phone gets an alert whenever a code moves or someone is paused.",
    off: "Get an alert on this phone whenever a code moves or someone is paused.",
    blocked: "Notifications are blocked for this app. Allow them in your browser's site settings, then reload.",
    unsupported: "This browser can't show alerts. Use Chrome on your phone.",
    "needs-install": "On iPhone, add the app to your home screen first, then open it from there and come back here.",
  }[state];

  return (
    <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
      <p className="font-semibold text-ink">Alerts on this phone</p>
      <p className="text-sm text-muted">{note}</p>
      {(state === "off" || state === "on") && (
        <button
          type="button"
          onClick={state === "off" ? turnOn : turnOff}
          className={
            state === "off"
              ? "rounded-lg bg-sunrise px-3 py-2 text-sm font-semibold text-on-sunrise"
              : "rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink"
          }
        >
          {state === "off" ? "Turn on alerts" : "Turn off alerts"}
        </button>
      )}
    </div>
  );
}
