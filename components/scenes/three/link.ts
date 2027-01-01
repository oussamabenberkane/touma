import type { SceneId } from "../scene-slot";
import type { Slot } from "../store";

/**
 * The ball is handed from one scene to the next like a pass. It leaves a scene
 * sideways, falls along the empty page margin, and enters the next scene from
 * the side, so it never passes over text.
 */
interface Pair { from: SceneId; to: SceneId; side: 1 | -1; p: number }

const ORDER: SceneId[] = ["opening", "stats", "play", "video", "availability", "career", "gallery", "contact"];
/** In the gallery the ball visits this view. */
const GALLERY_STOP = 1;
const pairs = new Map<string, Pair>();

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Trip { x: number; y: number; r: number; from: Slot; to: Slot; p: number }

export const linked = (slot: Slot) =>
  slot.id === "gallery" ? slot.variant === GALLERY_STOP : ORDER.includes(slot.id);

const anchor = (slot: Slot) => ({
  x: slot.rect.left + (slot.ball.r ? slot.ball.x : slot.rect.width / 2),
  y: slot.rect.top + (slot.ball.r ? slot.ball.y : slot.rect.height / 2),
  r: slot.ball.r || 24,
});

/** Moves every pair along with the scroll and returns the trip to draw, if any. */
export function followScroll(slots: Iterable<Slot>, scrollY: number, vh: number, vw: number, dt: number): Trip | null {
  const present = ORDER.flatMap((id) => {
    for (const slot of slots) if (slot.id === id && linked(slot)) return [slot];
    return [];
  });
  // The same numbers as --gutter and --page, which grow with the text on large screens.
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const gutter = clamp(vw * 0.05, 1.25 * rem, 5 * rem);
  const content = Math.min(vw - 2 * gutter, 84 * rem);
  let trip: Trip | null = null;

  present.forEach((slot, i) => {
    if (i === 0) slot.arrive = 1;
    if (i === present.length - 1) slot.leave = 0;
  });

  for (let i = 0; i + 1 < present.length; i++) {
    const from = present[i];
    const to = present[i + 1];
    const key = `${from.id}>${to.id}`;
    let pair = pairs.get(key);
    const start = from.rect.top + from.rect.height / 2 - vh * 0.3;
    const end = Math.max(to.rect.top + to.rect.height / 2 - vh * 0.72, start + vh * 0.35);
    const raw = clamp((scrollY - start) / (end - start));
    if (!pair) {
      pair = { from: from.id, to: to.id, side: to.id === "contact" ? -1 : 1, p: raw };
      pairs.set(key, pair);
    }
    pair.p += (raw - pair.p) * (1 - Math.exp(-9 * dt));
    if (Math.abs(raw - pair.p) < 0.0015) pair.p = raw;
    const { p } = pair;
    if (from.leave !== p) from.wake = Math.max(from.wake, performance.now() + 300);
    if (to.arrive !== p) to.wake = Math.max(to.wake, performance.now() + 300);
    from.leave = p;
    to.arrive = p;
    if (p <= 0 || p >= 1) continue;

    const a = anchor(from);
    const b = anchor(to);
    const y = mix(a.y, b.y, p);
    const lane = vw / 2 + pair.side * (content / 2 + gutter / 2);
    const out = ease(clamp((y - a.y) / Math.max(40, from.rect.top + from.rect.height - 56 - a.y)));
    const back = ease(clamp((b.y - y) / Math.max(40, b.y - to.rect.top - 24)));
    const travel = Math.min(18, gutter * 0.34);
    const inside = y < (a.y + b.y) / 2;
    const away = inside ? out : back;
    const home = inside ? a : b;
    const next: Trip = {
      x: mix(home.x, lane, away), y, r: mix(home.r, travel, away), from, to, p,
    };
    const onScreen = y > scrollY - 80 && y < scrollY + vh + 80;
    if (onScreen || !trip) trip = next;
  }
  return trip;
}
