/**
 * Shared timeline clock between the 3D FH steel-block opening and the Hero cybernetic-to-human morph.
 * - 0.00 -> 3.45s: 3D steel tiles extrude "F" then "H" with studio chrome sheen & violet underglow
 * - 3.45 -> 4.25s: Wall drops away, revealing 100% full cybernetic Hanan as "Fadhilah" & "Hanan" slide in
 * - 4.35 -> 5.70s: Electric violet plasma wave morphs cybernetic Hanan into real studio portrait
 * - 5.95s: Opening completes; interactive violet X-ray hover stays live
 */
export const OPEN = 3.45;
export const END = 5.95;

declare global {
  interface Window {
    ahIntro?: boolean;
    __fhBoot?: { theme?: string; motion?: boolean; intro?: boolean };
  }
}

let introConsumed = false;

/**
 * Restores runtime <html> dataset attributes (data-theme, data-motion) if a host proxy
 * script (e.g. Netlify free-tier HUD) triggers React root hydration recovery and strips them.
 */
export function rehydrateHtmlAttrs() {
  if (typeof window === "undefined") return;
  const d = document.documentElement;
  try {
    const stored = localStorage.getItem("ah-theme");
    if (stored === "dark" || window.__fhBoot?.theme === "dark") {
      d.dataset.theme = "dark";
    }
  } catch {}
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    d.dataset.motion = "full";
  }
}

export function shouldPlayIntro(): boolean {
  if (introConsumed || typeof window === "undefined") return false;
  if (location.pathname !== "/" || Boolean(location.hash)) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return document.documentElement.dataset.intro === "play" || window.__fhBoot?.intro === true;
}

export function isIntroPending(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(document.documentElement.dataset.intro) || shouldPlayIntro();
}

export function consumeIntro() {
  introConsumed = true;
  if (typeof window !== "undefined" && window.__fhBoot) {
    window.__fhBoot.intro = false;
  }
}

type Listener = (t: number) => void;
const listeners = new Set<Listener>();
let now = END;
let arrive = () => {};
const portrait = new Promise<void>((done) => {
  arrive = done;
});

export const stage = {
  get time() {
    return now;
  },
  set(t: number) {
    now = t;
    listeners.forEach((f) => f(t));
  },
  watch(f: Listener) {
    listeners.add(f);
    f(now);
    return () => {
      listeners.delete(f);
    };
  },
  arrive: () => arrive(),
  ready: (limit = 7000) => Promise.race([portrait, new Promise<void>((done) => setTimeout(done, limit))]),
};
