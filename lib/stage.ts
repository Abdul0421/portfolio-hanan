/** Shared timeline clock between the 3D steel loader and the hero portrait reveal. */
export const END = 5.44;
export const OPEN = 3;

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
  ready: (limit = 6000) => Promise.race([portrait, new Promise<void>((done) => setTimeout(done, limit))]),
};
