// Phones offer "install this app" once, early. We keep that offer so Settings can show a button.
import { useSyncExternalStore } from "react";

type Offer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let offer: Offer | null = null;
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((tell) => tell());

export function keepInstallOffer(event: Event) {
  event.preventDefault();
  offer = event as Offer;
  tellAll();
}
export async function install() {
  if (!offer) return;
  await offer.prompt();
  await offer.userChoice;
  offer = null; // each offer works only once
  tellAll();
}

export type InstallState = "installed" | "ready" | "by-hand";
function read(): InstallState {
  const iphone = (navigator as Navigator & { standalone?: boolean }).standalone;
  if (iphone || window.matchMedia("(display-mode: standalone)").matches) return "installed";
  return offer ? "ready" : "by-hand";
}
function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}
export const useInstall = () => useSyncExternalStore(subscribe, read, () => "by-hand" as InstallState);
