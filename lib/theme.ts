// Theme choice: dark is the default. Students can pick light, or follow their phone's setting.
export type ThemeChoice = "dark" | "light" | "system";

export const THEME_KEY = "theme";

// Runs before the page is drawn, so the saved theme appears instantly with no flash.
export const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||(t==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches)){document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;

export function applyTheme(choice: ThemeChoice) {
  const light =
    choice === "light" || (choice === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  if (light) document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
}
