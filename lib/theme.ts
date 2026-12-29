export type Theme = "light" | "dark";

export const THEME_EVENT = "ah-theme";

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#130f24" : "#e9e7f1");
  dispatchEvent(new Event(THEME_EVENT));
}

/** Switches light/dark theme with an expanding circular View Transition from the click point. */
export function switchTheme(theme: Theme, x: number, y: number) {
  try {
    localStorage.setItem("ah-theme", theme);
  } catch {}
  const root = document.documentElement;
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return applyTheme(theme);
  root.dataset.switching = "true";
  const t = document.startViewTransition(() => applyTheme(theme));
  t.ready
    .then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 850, easing: "cubic-bezier(0.6, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => undefined);
  t.finished.finally(() => delete root.dataset.switching);
}
