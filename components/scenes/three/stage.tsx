"use client";

import { advance, createRoot, extend, useFrame, type ReconcilerRoot } from "@react-three/fiber";
import { Suspense, lazy, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Quaternion, RingGeometry, Scene, ShadowMaterial, WebGLRenderer,
} from "three";
import { breakGame, isGameMoving } from "../game/game-store";
import type { SceneId } from "../scene-slot";
import {
  CONTINUOUS, allSlots, getMounted, getServerMounted, isPaused, setFailed, setKick, subscribe, type Slot,
} from "../store";
import { BallModel, CameraContext, SlotContext, ballSpin, disposeKit, turnBall } from "./kit";
import { followScroll, type Trip } from "./link";
import { AvailabilityScene } from "./scenes/availability";
import { CareerScene } from "./scenes/career";
import { ContactScene } from "./scenes/contact";
import { GalleryScene } from "./scenes/gallery";
import { OpeningScene } from "./scenes/opening";
import { PlayScene } from "./scenes/play";
import { StatsScene } from "./scenes/stats";
import { VideoScene } from "./scenes/video";

/** Only what the scenes use, so the rest of three.js stays out of the download. */
extend({
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, OrthographicCamera,
  PlaneGeometry, RingGeometry, Scene, ShadowMaterial,
});

/** A download of its own, asked for only when the visitor starts the game. */
const GameScene = lazy(() =>
  import("./scenes/game").then<{ default: ComponentType }, { default: ComponentType }>(
    (module) => ({ default: module.GameScene }),
    () => {
      breakGame();
      return { default: () => null };
    },
  ));

/** Asked for when the visitor first presses her photo. */
const PortraitScene = lazy(() =>
  import("./scenes/portrait").then((module) => ({ default: module.PortraitScene })));

const scenes: Record<SceneId, ComponentType> = {
  opening: OpeningScene, stats: StatsScene, play: PlayScene, video: VideoScene, availability: AvailabilityScene,
  career: CareerScene, gallery: GalleryScene, contact: ContactScene, game: GameScene,
  portrait: PortraitScene,
};

/** Room for the travelling ball, in CSS pixels. It is scaled down from here. */
const TRAVEL_BOX = 144;
const TRAVEL_FILL = 0.92;

interface Live {
  root: ReconcilerRoot<HTMLCanvasElement>;
  gl: WebGLRenderer;
  overlay: HTMLCanvasElement;
  /** Holds the overlay and cuts it off at the page's sides, so it can never widen the page. */
  layer: HTMLElement;
  raf: number;
  last: number;
  scrollY: number;
  trip: Trip | null;
  /** Lowered step by step on slow machines. */
  quality: number;
  slow: number;
  stop: () => void;
}
let live: Live | null = null;
let starting: Promise<void> | null = null;

/** One renderer draws every scene in turn, then each result is copied to its slot. */
function paint(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera | OrthographicCamera, target: HTMLCanvasElement, w: number, h: number) {
  const source = gl.domElement;
  if (source.width < w || source.height < h) {
    gl.setSize(Math.max(source.width, w), Math.max(source.height, h), false);
  }
  if (target.width !== w || target.height !== h) {
    target.width = w;
    target.height = h;
  }
  gl.setViewport(0, 0, w, h);
  gl.setScissor(0, 0, w, h);
  gl.setScissorTest(true);
  gl.render(scene, camera);
  const context = target.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, w, h);
  context.drawImage(source, 0, source.height - h, w, h, 0, 0, w, h);
}

const pixels = (lite: boolean) => Math.min(window.devicePixelRatio || 1, lite ? 2 : 1.75) * (live?.quality ?? 1);

function paintSlot(slot: Slot, scene: Scene, camera: PerspectiveCamera) {
  if (!live) return;
  const ratio = pixels(slot.lite);
  paint(live.gl, scene, camera, slot.canvas, Math.round(slot.rect.width * ratio), Math.round(slot.rect.height * ratio));
  slot.onDrawn();
}

/** Lets the graphics card prepare the game while the page stays responsive. */
async function prepare(state: { ready: boolean }, scene: Scene, camera: PerspectiveCamera) {
  try {
    await live?.gl.compileAsync(scene, camera);
  } finally {
    state.ready = true;
    resume();
  }
}

function SlotScene({ slot }: { slot: Slot }) {
  const scene = useRef<Scene>(null);
  const [camera] = useState(() => new PerspectiveCamera(30, 1, 0.5, 80));
  const preparing = useRef<{ ready: boolean } | null>(slot.id === "game" ? null : { ready: true });
  const Content = scenes[slot.id];
  useFrame(() => {
    // Empty while its code is still loading: the still picture stays until then.
    if (!slot.drawing || !scene.current?.children.length) return;
    if (!preparing.current) {
      preparing.current = { ready: false };
      void prepare(preparing.current, scene.current, camera);
    }
    if (preparing.current.ready) paintSlot(slot, scene.current, camera);
  }, 1);
  return (
    <SlotContext value={slot}>
      <CameraContext value={camera}>
        <scene ref={scene}>
          <Suspense fallback={null}><Content /></Suspense>
        </scene>
      </CameraContext>
    </SlotContext>
  );
}

const viewA = new Quaternion();
const viewB = new Quaternion();

function paintTrip(scene: Scene, ball: Group, camera: OrthographicCamera) {
  if (!live) return;
  const { trip, overlay } = live;
  overlay.style.visibility = trip ? "visible" : "hidden";
  if (!trip) return;
  viewA.fromArray(trip.from.ball.view).slerp(viewB.fromArray(trip.to.ball.view), trip.p).invert();
  ball.quaternion.copy(viewA).multiply(ballSpin);
  const size = Math.round(TRAVEL_BOX * pixels(false));
  paint(live.gl, scene, camera, overlay, size, size);
  const scale = (2 * trip.r) / (TRAVEL_BOX * TRAVEL_FILL);
  overlay.style.transform =
    `translate(${trip.x - TRAVEL_BOX / 2}px, ${trip.y - TRAVEL_BOX / 2}px) scale(${scale})`;
}

/** The ball between two scenes, on a small canvas that lies over the page margin. */
function TravellingBall() {
  const scene = useRef<Scene>(null);
  const ball = useRef<Group>(null);
  const [camera] = useState(() => {
    const e = 1 / TRAVEL_FILL;
    const next = new OrthographicCamera(-e, e, e, -e, 0.1, 10);
    next.position.z = 4;
    next.updateMatrixWorld();
    return next;
  });
  useFrame(() => {
    if (scene.current && ball.current) paintTrip(scene.current, ball.current, camera);
  }, 1);
  return (
    <scene ref={scene}>
      <hemisphereLight args={[0xffffff, 0xe3d9f8, 2.1]} />
      <directionalLight position={[-3, 6, 5]} intensity={1.9} />
      <group ref={ball}><BallModel /></group>
    </scene>
  );
}

function Stage() {
  const mounted = useSyncExternalStore(subscribe, getMounted, getServerMounted);
  return (
    <>
      {mounted.map((slot) => <SlotScene key={slot.key} slot={slot} />)}
      <TravellingBall />
    </>
  );
}

const damp = (from: number, to: number, speed: number, dt: number) => {
  const next = from + (to - from) * (1 - Math.exp(-speed * dt));
  return Math.abs(to - next) < 0.0008 ? to : next;
};

/** Measures, moves and decides what needs drawing. Returns whether to keep going. */
function update(state: Live, now: number): boolean {
  const dt = Math.min(0.05, Math.max(0.001, (now - state.last) / 1000));
  state.last = now;
  const vh = window.innerHeight;
  const vw = document.documentElement.clientWidth;
  const { scrollX, scrollY } = window;
  const paused = isPaused();
  let busy = scrollY !== state.scrollY;
  state.scrollY = scrollY;

  for (const slot of allSlots()) {
    const box = slot.el.getBoundingClientRect();
    if (Math.abs(slot.rect.width - box.width) > 0.5) slot.wake = now + 400;
    slot.rect = { left: box.left + scrollX, top: box.top + scrollY, width: box.width, height: box.height };
    slot.visible = box.bottom > -40 && box.top < vh + 40;
  }
  state.trip = followScroll(allSlots(), scrollY, vh, vw, dt);
  if (state.trip) {
    const { p, from } = state.trip;
    turnBall(dt * (paused ? 0 : 1.2));
    // A trip at rest needs no new frame unless the ball is turning by itself.
    busy ||= !paused && (p > 0 && p < 1) && from.near;
  }

  let moving = false;
  for (const slot of allSlots()) {
    const middle = slot.rect.top + slot.rect.height / 2;
    const before = slot.scroll + slot.yaw + slot.pitch + slot.spin;
    slot.scroll = damp(slot.scroll, Math.min(1, Math.max(0, (scrollY - middle + vh * 0.72) / (vh * 0.42))), 5, dt);
    slot.yaw = damp(slot.yaw, slot.yawGoal, slot.dragging ? 14 : 3.2, dt);
    slot.pitch = damp(slot.pitch, slot.pitchGoal, slot.dragging ? 14 : 3.2, dt);
    if (!slot.dragging) {
      slot.spin += slot.spinSpeed * dt;
      slot.spinSpeed = damp(slot.spinSpeed, 0, 1.8, dt);
    }
    if (Math.abs(before - slot.scroll - slot.yaw - slot.pitch - slot.spin) > 0.0002) slot.wake = Math.max(slot.wake, now + 120);
    const playing = slot.id === "game" && isGameMoving();
    const alive = playing || (CONTINUOUS.has(slot.id) && !paused);
    slot.drawing = slot.near && slot.visible && (alive || now < slot.wake || slot.el.dataset.live !== "true");
    slot.dt = dt;
    if (slot.drawing) {
      if (!paused || playing) slot.time += dt;
      moving = true;
    }
  }
  if (moving && !paused) turnBall(dt * 0.35);

  // Three slow stretches in a row lower the resolution one step.
  if (moving) {
    state.slow = dt > 0.034 ? state.slow + 1 : Math.max(0, state.slow - 1);
    if (state.slow > 45 && state.quality > 0.5) {
      state.quality -= 0.25;
      state.slow = 0;
    }
  }
  return moving || busy || state.trip !== null && !paused;
}

function frame(now: number) {
  if (!live) return;
  live.raf = 0;
  if (document.hidden) return;
  const more = update(live, now);
  advance(now / 1000);
  if (more) schedule();
}
function schedule() {
  if (live && !live.raf) live.raf = requestAnimationFrame(frame);
}
function resume() {
  if (live && !live.raf) live.last = performance.now() - 16;
  schedule();
}

function teardown() {
  const old = live;
  if (!old) return;
  live = null;
  cancelAnimationFrame(old.raf);
  old.stop();
  old.layer.remove();
  old.root.unmount();
  disposeKit();
  setKick(() => {});
}

async function start() {
  const canvas = document.createElement("canvas");
  let gl: WebGLRenderer;
  try {
    gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    setFailed(true);
    return;
  }
  await document.fonts.ready;
  const root = createRoot(canvas);
  await root.configure({
    gl, size: { width: 2, height: 2, top: 0, left: 0 }, dpr: 1, frameloop: "never", flat: true,
    shadows: { enabled: true, type: PCFShadowMap },
  });

  const overlay = document.createElement("canvas");
  overlay.style.cssText =
    `position:absolute;left:0;top:0;width:${TRAVEL_BOX}px;height:${TRAVEL_BOX}px;z-index:5;pointer-events:none;visibility:hidden`;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.dataset.print = "hide";
  layer.style.cssText = "position:absolute;left:0;top:0;width:100%;height:0;overflow-x:clip;overflow-y:visible;pointer-events:none";
  layer.append(overlay);
  document.body.append(layer);

  const events = new AbortController();
  const { signal } = events;
  window.addEventListener("scroll", resume, { passive: true, signal });
  window.addEventListener("resize", resume, { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  canvas.addEventListener("webglcontextlost", () => {
    // Back to the still pictures until the browser gives the context back.
    allSlots().forEach((slot) => delete slot.el.dataset.live);
    overlay.style.visibility = "hidden";
    if (live) cancelAnimationFrame(live.raf);
    if (live) live.raf = -1;
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    if (live) live.raf = 0;
    resume();
  }, { signal });
  const unsubscribe = subscribe(() => {
    if (allSlots().size === 0) teardown();
  });

  live = {
    root, gl, overlay, layer, raf: 0, last: performance.now(), scrollY: -1, trip: null, quality: 1, slow: 0,
    stop: () => {
      events.abort();
      unsubscribe();
    },
  };
  setKick(resume);
  root.render(<Stage />);
  resume();
}

/** Safe to call from every slot: only the first call creates the renderer. */
export function startStage(): Promise<void> {
  if (live) {
    resume();
    return Promise.resolve();
  }
  starting ??= start().finally(() => {
    starting = null;
  });
  return starting;
}
