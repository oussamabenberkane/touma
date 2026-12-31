import type { SceneId } from "./scene-slot";

/** Everything a live scene shares with the page: size, scroll, drag, and its ball. */
export interface Slot {
  key: string;
  id: SceneId;
  variant: number;
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Document coordinates, CSS pixels. */
  rect: { left: number; top: number; width: number; height: number };
  /** Close enough to the viewport to exist. */
  near: boolean;
  visible: boolean;
  /** Fewer details, for phones. */
  lite: boolean;
  /** 0 to 1 while the scene crosses the middle of the screen, smoothed. */
  scroll: number;
  /** Look-around angles in radians, smoothed. They return to 0 after a drag. */
  yaw: number;
  pitch: number;
  yawGoal: number;
  pitchGoal: number;
  /** Free rotation that keeps its momentum, for round things. */
  spin: number;
  spinSpeed: number;
  dragging: boolean;
  taps: number;
  /** Seconds this scene has been moving, without pauses. */
  time: number;
  dt: number;
  /** The ball's trip from the previous scene (1: here) and to the next (0: still here). */
  arrive: number;
  leave: number;
  /** Where the scene's ball is, in CSS pixels inside the slot. */
  ball: { x: number; y: number; r: number; view: [number, number, number, number] };
  /** Draw until this time (ms) even if nothing moves by itself. */
  wake: number;
  drawing: boolean;
  onDrawn: () => void;
}

/** Scenes that move by themselves, so they get a pause button. */
export const CONTINUOUS: ReadonlySet<SceneId> = new Set<SceneId>(["opening", "play", "availability"]);
/** Scenes that can be turned by dragging. */
export const DRAGGABLE: ReadonlySet<SceneId> = new Set<SceneId>(["opening", "stats", "play", "availability"]);
export const isDraggable = (id: SceneId, variant: number) =>
  DRAGGABLE.has(id) || (id === "gallery" && variant % 3 === 2);

const listeners = new Set<() => void>();
const slots = new Set<Slot>();
let mounted: readonly Slot[] = [];
let paused = false;
let failed = false;
let kick = () => {};

const emit = () => listeners.forEach((listener) => listener());

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const allSlots = () => slots;
export const getMounted = () => mounted;
const none: readonly Slot[] = [];
export const getServerMounted = () => none;

/** The render loop registers itself here, so the page can wake it. */
export const setKick = (next: () => void) => {
  kick = next;
};
export const wakeUp = () => kick();

export function refreshMounted() {
  mounted = [...slots].filter((slot) => slot.near);
  emit();
  kick();
}

export function register(slot: Slot) {
  slots.add(slot);
  return () => {
    slots.delete(slot);
    refreshMounted();
  };
}

/** Keeps drawing one scene for a while, after the page asked it to change. */
export function wakeSlot(el: HTMLElement, ms: number) {
  for (const slot of slots) if (slot.el === el) slot.wake = performance.now() + ms;
  kick();
}

export const isPaused = () => paused;
export const togglePaused = () => {
  paused = !paused;
  emit();
  kick();
};

export const hasFailed = () => failed;
export const setFailed = (next: boolean) => {
  failed = next;
  emit();
};
export const no = () => false;

let probe: boolean | null = null;
/** Asks once, before any 3D code is downloaded. */
export function canRender() {
  if (probe === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      probe = gl !== null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      probe = false;
    }
    if (!probe) setFailed(true);
  }
  return probe;
}
