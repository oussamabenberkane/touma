"use client";

import { use, useEffect, useRef, useSyncExternalStore } from "react";
import { beginPlay, breakGame, getGame, subscribeGame } from "./game/game-store";
import { LabelContext } from "./scene-labels";
import type { SceneId } from "./scene-slot";
import styles from "./scene-slot.module.css";
import {
  CONTINUOUS, canRender, isDraggable, isPaused, no, refreshMounted, register, subscribe,
  togglePaused, wakeUp, type Slot,
} from "./store";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (listener: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const motionAllowed = () => !window.matchMedia(REDUCED).matches;

/** Text and first paint come first; the 3D code is only asked for afterwards. */
const pageReady = () =>
  new Promise<void>((resolve) => {
    const idle = () =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(() => resolve(), { timeout: 1200 })
        : setTimeout(resolve, 200);
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });

const newSlot = (id: SceneId, variant: number, el: HTMLElement, canvas: HTMLCanvasElement): Slot => ({
  key: `${id}-${variant}`, id, variant, el, canvas,
  rect: { left: 0, top: 0, width: 1, height: 1 },
  near: false, visible: false, lite: window.matchMedia("(max-width: 48rem)").matches,
  scroll: 0, yaw: 0, pitch: 0, yawGoal: 0, pitchGoal: 0, spin: 0, spinSpeed: 0, dragging: false, taps: 0,
  time: 0, dt: 0, arrive: 1, leave: 0,
  ball: { x: 0, y: 0, r: 0, view: [0, 0, 0, 1] },
  wake: 0, drawing: false, onDrawn: () => {},
});

/** Horizontal drags look around. Vertical ones stay with the page (touch-action). */
function listenToDrag(slot: Slot, signal: AbortSignal) {
  let from: { x: number; y: number; id: number } | null = null;
  let moved = 0;
  const { el } = slot;
  el.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    from = { x: event.clientX, y: event.clientY, id: event.pointerId };
    moved = 0;
    slot.dragging = true;
    wakeUp();
  }, { signal });
  el.addEventListener("pointermove", (event) => {
    if (!from || event.pointerId !== from.id) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6 && !el.hasPointerCapture(event.pointerId)) el.setPointerCapture(event.pointerId);
    from.x = event.clientX;
    from.y = event.clientY;
    slot.yawGoal = Math.max(-0.8, Math.min(0.8, slot.yawGoal - dx * 0.006));
    if (event.pointerType === "mouse") {
      slot.pitchGoal = Math.max(-0.3, Math.min(0.3, slot.pitchGoal + dy * 0.004));
    }
    slot.spin += dx * 0.008;
    slot.spinSpeed = dx * 0.25;
    wakeUp();
  }, { signal });
  const end = (event: PointerEvent) => {
    if (!from) return;
    from = null;
    slot.dragging = false;
    slot.yawGoal = 0;
    slot.pitchGoal = 0;
    if (event.type === "pointerup" && moved < 6) slot.taps += 1;
    wakeUp();
  };
  el.addEventListener("pointerup", end, { signal });
  el.addEventListener("pointercancel", end, { signal });
}

/** Swaps a still picture for its live scene when the visitor gets close to it. */
export function SceneMount({ id, variant }: { id: SceneId; variant: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = use(LabelContext);
  const paused = useSyncExternalStore(subscribe, isPaused, no);
  const motion = useSyncExternalStore(subscribeMotion, motionAllowed, no);
  // The game waits for its button: nothing is downloaded or drawn before. Because the
  // visitor starts it, it may move even with reduced motion.
  const opened = useSyncExternalStore(subscribeGame, () => getGame().phase !== "idle", no);
  const enabled = id === "game" ? opened : motion;

  useEffect(() => {
    const el = canvas.current?.closest<HTMLElement>("[data-scene]");
    if (!enabled || !el || !canvas.current || !canRender()) return;
    const controller = new AbortController();
    const slot = newSlot(id, variant, el, canvas.current);
    slot.onDrawn = () => {
      el.dataset.live = "true";
      // The first ball waits until the visitor can see it.
      if (id === "game" && getGame().phase === "loading") beginPlay();
    };
    const unregister = register(slot);
    if (isDraggable(id, variant)) listenToDrag(slot, controller.signal);
    const observer = new IntersectionObserver(
      ([entry]) => {
        slot.near = entry.isIntersecting;
        if (!slot.near) delete el.dataset.live;
        refreshMounted();
        if (!slot.near) return;
        void pageReady()
          .then(() => (controller.signal.aborted ? null : import("./three/stage")))
          .then((stage) => {
            if (!controller.signal.aborted) return stage?.startStage();
          })
          .catch(() => {
            // The still picture stays: nothing on the page depends on the scene.
            if (id === "game") breakGame();
          });
      },
      { rootMargin: "60% 0px" },
    );
    observer.observe(el);
    return () => {
      controller.abort();
      observer.disconnect();
      delete el.dataset.live;
      unregister();
    };
  }, [enabled, id, variant]);

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={isDraggable(id, variant) ? `${styles.canvas} ${styles.draggable}` : styles.canvas}
      />
      {labels && CONTINUOUS.has(id) ? (
        <button
          type="button"
          className={styles.pause}
          onClick={togglePaused}
          aria-label={paused ? labels.play : labels.pause}
          title={paused ? labels.play : labels.pause}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
            <path d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
          </svg>
        </button>
      ) : null}
    </>
  );
}
