"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { measureBands } from "@/lib/bands";
import { createGround, type Ground as Land } from "./land";
import s from "./Ground.module.css";

/** Living WebGL2 contour terrain background across the public portfolio. */
export function Ground() {
  const ref = useRef<HTMLCanvasElement>(null);
  const path = usePathname();

  useEffect(() => {
    const measure = () => {
      measureBands();
      dispatchEvent(new Event("ah-layout"));
    };
    measure();
    const box = new ResizeObserver(measure);
    box.observe(document.body);
    return () => box.disconnect();
  }, [path]);

  useEffect(() => {
    let land: Land | null = null;
    try {
      land = createGround(ref.current!);
    } catch (e) {
      console.error(e);
    }
    if (land) document.documentElement.dataset.ground = "on";
    return () => {
      delete document.documentElement.dataset.ground;
      land?.dispose();
    };
  }, []);

  return <canvas ref={ref} className={s.ground} aria-hidden="true" />;
}
