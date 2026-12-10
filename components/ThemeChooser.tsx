"use client";

import { useSyncExternalStore } from "react";
import { Moon, Smartphone, Sun, type LucideIcon } from "lucide-react";
import { applyTheme, THEME_KEY, type ThemeChoice } from "@/lib/theme";

const options: { value: ThemeChoice; label: string; detail: string; icon: LucideIcon }[] = [
  { value: "dark", label: "Dark", detail: "The default look", icon: Moon },
  { value: "light", label: "Light", detail: "Easier in bright sunlight", icon: Sun },
  { value: "system", label: "Match my phone", detail: "Follows your phone's setting", icon: Smartphone },
];

const CHANGE_EVENT = "themechange";

// Reads the saved choice, and re-reads it whenever it changes.
function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
function readChoice(): ThemeChoice {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === "light" || saved === "system" ? saved : "dark";
}

export function ThemeChooser() {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "dark" as ThemeChoice);

  function choose(value: ThemeChoice) {
    localStorage.setItem(THEME_KEY, value);
    applyTheme(value);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <fieldset>
      <legend className="font-display text-xl font-bold">Appearance</legend>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {options.map(({ value, label, detail, icon: Icon }) => {
          const selected = choice === value;
          return (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3.5 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sunrise ${
                selected ? "border-sunrise bg-surface" : "border-line hover:border-muted"
              }`}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={selected}
                onChange={() => choose(value)}
                className="sr-only"
              />
              <Icon aria-hidden size={22} className={selected ? "text-sunrise-ink" : "text-muted"} />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted">{detail}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
