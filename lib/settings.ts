import { SETTINGS_KEY } from "@/lib/settings-key";
import { createStore } from "@/lib/store";

export type Settings = {
  view: "3d" | "2d"; // how the map opens
  pace: "easy" | "normal" | "fast";
  voice: boolean; // speak the turns
  awake: boolean; // keep the screen on while walking
  text: "normal" | "large" | "larger";
};

export const settings = createStore<Settings>(SETTINGS_KEY, {
  view: "3d",
  pace: "normal",
  voice: true,
  awake: true,
  text: "normal",
});

export const metresPerSecond: Record<Settings["pace"], number> = { easy: 1.0, normal: 1.3, fast: 1.6 };
