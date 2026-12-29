"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { consumeIntro, END, OPEN, rehydrateHtmlAttrs, shouldPlayIntro, stage } from "@/lib/stage";
import { currentTheme } from "@/lib/theme";
import { flatWall } from "./flat";
import { createScene, type Scene } from "./loader-scene";
import s from "./Loader.module.css";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useIsomorphicLayoutEffect(() => {
    rehydrateHtmlAttrs();
    const html = document.documentElement;
    if (!shouldPlayIntro()) return;
    // Re-assert synchronously before paint in case React root hydration recovery stripped <html> attrs
    html.dataset.intro = "play";
    window.ahIntro = true;
    stage.set(0);

    let scene: Scene | null = null;
    let raf = 0;
    let t = 0;
    let last = 0;
    let ready = false;
    let slow = 0;
    let frames = 0;
    let touched = 0;
    let speed = 1;
    let eased = CSS.supports("-webkit-touch-callout", "none");
    let wall = true;
    let over = false;
    const touch = matchMedia("(pointer: coarse)").matches;

    const finish = () => {
      over = true;
      cancelAnimationFrame(raf);
      consumeIntro();
      delete html.dataset.intro;
      stage.set(END);
      setDone(true);
    };

    const skip = () => {
      const now = performance.now();
      if (now - touched < 300) return;
      touched = now;
      if (t >= OPEN || !ready) finish();
      else {
        t = OPEN;
        speed = 2.0;
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        skip();
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      // Allow hydration warmup frames before evaluating GPU frame pacing
      if (wall && ++frames > 16 && dt < 1) {
        slow += dt > 0.11 ? 1 : dt > 0.065 ? 0.35 : -0.3;
      }
      if ((slow = Math.max(0, slow)) > 16) {
        if (!eased) {
          eased = true;
          slow = 0;
          frames = 0;
          scene!.ease();
        } else if (ready && t >= 2.8) {
          wall = false;
          slow = 0;
          t = Math.max(t, OPEN);
          canvas.current!.dataset.off = "true";
        }
      }
      t += Math.min(dt, touch ? 1 / 8 : 1 / 18) * speed;
      if (!ready) t = Math.min(t, OPEN - 0.1);
      if (t >= END) return finish();
      if (wall) scene!.draw(t);
      stage.set(t);
      if (t >= OPEN && html.dataset.intro === "play") {
        html.dataset.intro = "open";
        root.current!.dataset.open = "true";
      }
    };

    addEventListener("keydown", onKey, { passive: true });
    try {
      scene = createScene(canvas.current!, currentTheme() === "dark" ? [0.16, 0.125, 0.29] : undefined);
    } catch (e) {
      console.error(e);
    }
    const begin = () => {
      stage.set(0);
      scene!.draw(0);
      root.current!.dataset.live = "true";
      stage.ready().then(() => {
        ready = true;
      });
      raf = requestAnimationFrame(tick);
    };
    if (scene) begin();
    else
      flatWall(canvas.current!)
        .catch(() => null)
        .then((flat) => {
          if (over) return;
          scene = flat;
          if (flat) begin();
          else finish();
        });

    return () => {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      if (t > 0.15 || location.pathname !== "/") {
        consumeIntro();
        delete html.dataset.intro;
      }
      scene?.dispose();
    };
  }, []);

  if (done) return null;
  return (
    <div ref={root} className={s.loader}>
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <button
        type="button"
        className={s.skip}
        onClick={() => {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        }}
      >
        Skip intro
      </button>
    </div>
  );
}
