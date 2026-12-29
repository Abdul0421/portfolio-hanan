"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { clamp, out4, smooth, span } from "@/lib/gl";
import { END, OPEN, stage } from "@/lib/stage";
import type { ProfileData } from "@/lib/types";
import { createPortrait, type Portrait } from "./portrait";
import s from "./Hero.module.css";

const PHOTO = "/portrait/photo.webp";
const MACHINE = "/portrait/machine.webp";

export function Hero({ profile }: { profile: ProfileData }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const $ = (k: string) => el.querySelector<HTMLElement>(`[data-part="${k}"]`)!;
    const parts = {
      first: $("first"),
      last: $("last"),
      who: $("who"),
      rest: el.querySelectorAll<HTMLElement>('[data-part="rest"]'),
    };
    let portrait: Portrait | null = null;
    let gone = false;

    const pose = (t: number) => {
      // Slide "Fadhilah" and "Hanan" in smoothly as the 3D FH steel wall clears away
      const slide = (1 - out4(span(t, OPEN + 0.35, 1.05))) * (innerWidth < innerHeight ? 105 : 64);
      const zoom = 1.1 - 0.1 * smooth(span(t, OPEN, 1.55));
      parts.first.style.transform = slide ? `translateX(${-slide}vw)` : "";
      parts.last.style.transform = slide ? `translateX(${slide}vw)` : "";
      parts.who.style.transform = zoom > 1 ? `translateX(-50%) scale(${zoom.toFixed(4)})` : "";
      const show = clamp((t - (OPEN + 1.45)) / 0.45);
      parts.rest.forEach((n) => (n.style.opacity = show < 1 ? String(show) : ""));
      // Hold full cybernetic android Hanan (burn = 0) for ~0.85s after wall opens,
      // then sweep electric violet plasma burn into real human Hanan (burn 0 -> 1)
      portrait?.set(span(t, OPEN + 0.9, 1.35), 1 - span(t, OPEN + 0.85, 0.75), t > OPEN && t < END);
    };
    createPortrait(cv, PHOTO, MACHINE, () => gone)
      .then((p) => {
        if (gone) return;
        portrait = p;
        pose(stage.time);
        if (p) parts.who.dataset.live = "true";
      })
      .catch(() => undefined)
      .then(() => {
        if (!gone) stage.arrive();
      });
    const stop = stage.watch(pose);

    const words = [parts.first, parts.last];
    const at = { x: 0, y: 0, r: 0 };
    const paint = () => {
      for (const w of words) {
        const b = w.getBoundingClientRect();
        w.style.setProperty("--px", `${at.x - b.left}px`);
        w.style.setProperty("--py", `${at.y - b.top}px`);
        w.style.setProperty("--pr", `${at.r}px`);
      }
    };
    const near = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (at.r < 1) Object.assign(at, { x: e.clientX, y: e.clientY });
      gsap.to(at, { x: e.clientX, y: e.clientY, r: innerHeight * 0.24, duration: 0.55, ease: "power3.out", overwrite: true, onUpdate: paint });
    };
    const away = () => gsap.to(at, { r: 0, duration: 0.7, ease: "power2.inOut", overwrite: true, onUpdate: paint });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) {
      el.addEventListener("pointermove", near, { passive: true });
      el.addEventListener("pointerleave", away);
    }
    return () => {
      gone = true;
      stop();
      gsap.killTweensOf(at);
      el.removeEventListener("pointermove", near);
      el.removeEventListener("pointerleave", away);
      portrait?.dispose();
    };
  }, []);

  return (
    <section ref={root} className={s.hero} data-tone="paper" data-hero aria-label="Introduction">
      <h1 className={s.name}>
        <span data-part="first" className={s.first} data-text={profile.firstName}>
          {profile.firstName}
        </span>{" "}
        <span data-part="last" className={s.last} data-text={profile.lastName}>
          {profile.lastName}
        </span>
      </h1>
      <p data-part="rest" className={s.role}>
        {profile.role}
      </p>
      <div data-part="who" className={s.who}>
        {/* eslint-disable-next-line @next/next/no-img-element -- exact pixel match with WebGL canvas */}
        <img src={PHOTO} width={1000} height={914} alt={`Portrait of ${profile.fullName}`} fetchPriority="high" />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <p data-part="rest" className={s.pitch}>
        {profile.pitch}
      </p>
      <div data-part="rest" className={s.actions}>
        <a className="btn" href="#work">
          See my work
        </a>
        <a className="btn line" href={profile.cvUrl} download>
          Download CV
        </a>
      </div>
    </section>
  );
}
