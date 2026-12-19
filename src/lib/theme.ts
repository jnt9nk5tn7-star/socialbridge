export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "sb-theme";

/** Runs inline in <head>: applies the saved theme (or the system preference) before paint. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})();`;

export function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // storage can be unavailable (private mode); the theme still applies for this page
  }
  window.dispatchEvent(new Event("sb-theme-change"));
}
