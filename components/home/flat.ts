import { smooth, span } from "@/lib/gl";
import { OPEN } from "@/lib/stage";
import type { Scene } from "./loader-scene";
import type { Portrait } from "./portrait";

const WALL = "/intro/wall.webp";
const ACROSS = 12.6 / 0.27;

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

/** Lightweight 2D fallback when WebGL2 is disabled on mobile devices. */
export async function flatWall(canvas: HTMLCanvasElement): Promise<Scene | null> {
  if (innerWidth > innerHeight) return null;
  const img = await load(WALL);
  const cx = canvas.getContext("2d");
  if (!cx) return null;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = (canvas.width = Math.round(canvas.clientWidth * dpr));
  const H = (canvas.height = Math.round(canvas.clientHeight * dpr));
  const wall = document.createElement("canvas");
  wall.width = W;
  wall.height = H;
  const k = Math.max(W / img.width, H / img.height);
  wall.getContext("2d")!.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);

  const cell = W / ACROSS;
  const cols = Math.ceil(ACROSS / 2);
  const rows = Math.ceil(H / cell / 2);
  const far = Math.hypot(cols, rows);
  const edge = (i: number, size: number) => Math.round(size / 2 + i * cell);
  const blocks: { x: number; y: number; w: number; h: number; fall: number; gone: boolean }[] = [];
  for (let i = -cols; i < cols; i++)
    for (let j = -rows; j < rows; j++) {
      const x = edge(i, W);
      const y = edge(j, H);
      blocks.push({
        x,
        y,
        w: edge(i + 1, W) - x,
        h: edge(j + 1, H) - y,
        fall: OPEN + (Math.hypot(i + 0.5, j + 0.5) / far) * 0.66 + Math.random() * 0.12,
        gone: false,
      });
    }

  let lit = false;
  return {
    draw(t) {
      if (!lit) {
        const light = smooth(span(t, 0, 0.45));
        cx.globalAlpha = 1;
        cx.fillStyle = "#0b0a13";
        cx.fillRect(0, 0, W, H);
        cx.globalAlpha = light;
        cx.drawImage(wall, 0, 0);
        lit = light === 1;
        if (!lit) return;
      }
      for (const b of blocks) {
        if (!b.gone && t > b.fall) {
          const left = 1 - smooth(span(t, b.fall + 0.1, 0.4));
          const w = Math.round(b.w * left);
          const h = Math.round(b.h * left);
          cx.clearRect(b.x, b.y, b.w, b.h);
          b.gone = !w || !h;
          if (b.gone) continue;
          const x = b.x + ((b.w - w) >> 1);
          const y = b.y + ((b.h - h) >> 1);
          cx.globalAlpha = 1;
          cx.drawImage(wall, x, y, w, h, x, y, w, h);
        }
      }
    },
    ease() {},
    dispose() {},
  };
}

export function flatPortrait(canvas: HTMLCanvasElement, photo: HTMLImageElement, machine: HTMLImageElement): Portrait | null {
  const cx = canvas.getContext("2d");
  if (!cx) return null;
  const POINTS = 160;
  const rough = Array.from({ length: POINTS }, () => Math.random());
  let burn = 1;
  const draw = () => {
    const W = canvas.width;
    const H = canvas.height;
    cx.clearRect(0, 0, W, H);
    cx.drawImage(burn < 1 ? machine : photo, 0, 0, W, H);
    if (burn <= 0 || burn >= 1) return;
    const reach = Math.max(0, burn * 1.35 - 0.12);
    const hole = new Path2D();
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * Math.PI * 2;
      const n = 0.4 * Math.sin(a * 3 + 1.3) + 0.26 * Math.sin(a * 7 + 0.4) + 0.18 * Math.sin(a * 13 + 2) + 0.3 * (rough[i] - 0.5);
      const r = (reach + n * Math.min(0.15, reach * 0.3)) * H;
      hole.lineTo(W * 0.498 + Math.cos(a) * r, H * 0.23 + Math.sin(a) * r);
    }
    hole.closePath();
    cx.save();
    cx.clip(hole);
    cx.clearRect(0, 0, W, H);
    cx.drawImage(photo, 0, 0, W, H);
    cx.restore();
    cx.save();
    cx.globalCompositeOperation = "source-atop";
    cx.lineJoin = "round";
    cx.shadowColor = "rgb(140 84 255)";
    cx.shadowBlur = H * 0.05;
    cx.strokeStyle = "rgb(150 96 255 / 0.8)";
    cx.lineWidth = H * 0.016;
    cx.stroke(hole);
    cx.strokeStyle = "rgb(240 232 255 / 0.9)";
    cx.lineWidth = H * 0.005;
    cx.stroke(hole);
    cx.restore();
  };
  const size = () => {
    if (!canvas.clientWidth) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    draw();
  };
  const box = new ResizeObserver(size);
  box.observe(canvas);
  size();
  return {
    set(b) {
      if (b === burn) return;
      burn = b;
      draw();
    },
    dispose: () => box.disconnect(),
  };
}
