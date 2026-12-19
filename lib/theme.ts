// Theme choice: dark is the default. Students can pick light, or follow their phone's setting.
import { SETTINGS_KEY } from "@/lib/settings-key";

export type ThemeChoice = "dark" | "light" | "system";

export const THEME_KEY = "theme";

// Text size: everything in the app is sized relative to this, so one number grows it all.
export const textSizes = { normal: "", large: "112.5%", larger: "125%" } as const;

export function applyTextSize(size: keyof typeof textSizes) {
  document.documentElement.style.fontSize = textSizes[size];
}

// Runs before the page is drawn, so the saved theme and text size appear instantly with no flash.
export const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||(t==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches)){document.documentElement.setAttribute('data-theme','light');}var s=JSON.parse(localStorage.getItem('${SETTINGS_KEY}')||'{}'),z=${JSON.stringify(textSizes)}[s.text];if(z){document.documentElement.style.fontSize=z;}}catch(e){}})();`;

export function applyTheme(choice: ThemeChoice) {
  const light =
    choice === "light" || (choice === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  if (light) document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
}
