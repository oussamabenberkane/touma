"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Matrix4,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, SRGBColorSpace, SphereGeometry,
  Vector3, type Group, type InstancedMesh, type Mesh,
} from "three";
import { COURT, normalize, type Vec3 } from "@/lib/court/geometry";
import type { Shot } from "../shots";
import type { Slot } from "../store";
import { BONES, JOINTS, backOf, drawFigures, type Figure } from "./figures";
import { linked } from "./link";

/* ---------- Slot and frame ---------- */

export const SlotContext = createContext<Slot | null>(null);
export const CameraContext = createContext<PerspectiveCamera | null>(null);

export function useSlot(): Slot {
  const slot = use(SlotContext);
  if (!slot) throw new Error("A scene needs a slot.");
  return slot;
}
export function useCamera(): PerspectiveCamera {
  const camera = use(CameraContext);
  if (!camera) throw new Error("A scene needs a camera.");
  return camera;
}

/** Runs before each drawn frame of this scene only. Lower `order` runs first; painting is 1. */
export function useScene(update: (slot: Slot, dt: number) => void, order = 0) {
  const slot = useSlot();
  useFrame(() => {
    if (slot.drawing) update(slot, slot.dt);
  }, order);
}

/* ---------- Numbers ---------- */

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
/** 0 before `from`, 1 after `to`. */
export const span = (v: number, from: number, to: number) => clamp((v - from) / (to - from));

/** A ball flight from a to b, peaking `lift` metres above the straight line. */
export function arc(out: Vector3, a: Vec3, b: Vec3, lift: number, t: number) {
  return out.set(mix(a[0], b[0], t), mix(a[1], b[1], t) + 4 * lift * t * (1 - t), mix(a[2], b[2], t));
}

/* ---------- Camera: same framing as the stills ---------- */

const offset = new Vector3();
export function aim(camera: PerspectiveCamera, shot: Shot, yaw = 0, pitch = 0) {
  const { eye, target, focal, center, view: [w, h] } = shot;
  offset.set(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
  const flat = Math.hypot(offset.x, offset.z);
  const distance = offset.length();
  const heading = Math.atan2(offset.z, offset.x) - yaw;
  const height = clamp(Math.atan2(offset.y, flat) + pitch, 0.02, 1.53);
  camera.position.set(
    target[0] + Math.cos(heading) * Math.cos(height) * distance,
    target[1] + Math.sin(height) * distance,
    target[2] + Math.sin(heading) * Math.cos(height) * distance,
  );
  camera.lookAt(target[0], target[1], target[2]);
  camera.fov = (2 * Math.atan(h / 2 / focal) * 180) / Math.PI;
  camera.aspect = w / h;
  camera.setViewOffset(w, h, w / 2 - center[0], h / 2 - center[1], w, h);
  camera.updateMatrixWorld();
}

const lerp3 = (a: readonly number[], b: readonly number[], t: number): Vec3 =>
  [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const between = (a: Shot, b: Shot, t: number): Shot => ({
  eye: lerp3(a.eye, b.eye, t), target: lerp3(a.target, b.target, t), focal: mix(a.focal, b.focal, t),
  center: [mix(a.center[0], b.center[0], t), mix(a.center[1], b.center[1], t)], view: a.view,
});

/* ---------- Shared colours, shapes and materials ---------- */

const RADIUS = 1;
/** A sphere from a cube, pressed in along the seams so the panels look sewn. */
function ballGeometry(detail: number) {
  const geometry = new BoxGeometry(2, 2, 2, detail, detail, detail);
  const position = geometry.getAttribute("position") as BufferAttribute;
  const normal = geometry.getAttribute("normal") as BufferAttribute;
  const point = [0, 0, 0];
  for (let i = 0; i < position.count; i++) {
    point[0] = position.getX(i);
    point[1] = position.getY(i);
    point[2] = position.getZ(i);
    const face = Math.abs(normal.getX(i)) > 0.5 ? 0 : Math.abs(normal.getY(i)) > 0.5 ? 1 : 2;
    const across = point[(face + 2) % 3];
    const along = point[(face + 1) % 3];
    const seam = Math.min(1 - Math.abs(across), Math.abs(Math.abs(across) - 1 / 3), 1 - Math.abs(along));
    const [x, y, z] = normalize([point[0], point[1], point[2]]);
    const r = RADIUS - 0.035 * Math.exp(-((seam / 0.075) ** 2));
    position.setXYZ(i, x * r, y * r, z * r);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The seams themselves, as thin flat bands just above the panels. */
function seamGeometry(width: number) {
  const vertices: number[] = [];
  const index: number[] = [];
  const steps = 20;
  const p = new Vector3();
  const q = new Vector3();
  const side = new Vector3();
  const at = (out: Vector3, face: number, s: number, across: number, t: number) => {
    const v = [0, 0, 0];
    v[face] = s;
    v[(face + 1) % 3] = t;
    v[(face + 2) % 3] = across;
    return out.set(v[0], v[1], v[2]).normalize();
  };
  for (let face = 0; face < 3; face++) {
    for (const s of [-1, 1]) {
      for (const across of [-1, -1 / 3, 1 / 3, 1]) {
        for (let i = 0; i <= steps; i++) {
          const t = -1 + (2 * i) / steps;
          at(p, face, s, across, t);
          at(q, face, s, across, t + 0.01).sub(p);
          side.crossVectors(p, q).normalize().multiplyScalar(width / 2);
          const n = vertices.length / 3;
          const r = 0.984;
          vertices.push(p.x * r + side.x, p.y * r + side.y, p.z * r + side.z);
          vertices.push(p.x * r - side.x, p.y * r - side.y, p.z * r - side.z);
          if (i < steps) index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  geometry.setIndex(index);
  return geometry;
}

function numberTexture(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const family = getComputedStyle(document.body).fontFamily;
    context.font = `800 122px ${family}`;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillStyle = color;
    context.fillText("5", 64, 106);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function build() {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => new Color(style.getPropertyValue(`--${name}`).trim());
  const color = {
    floor: token("floor"), lilac: token("lilac"), lilacDeep: token("lilac-deep"), violet: token("violet"),
    violetDeep: token("violet-deep"), ink: token("ink"), ball: token("ball"),
  };
  const flat = (c: Color) => new MeshBasicMaterial({ color: c });
  const solid = (c: Color, roughness = 0.6) => new MeshStandardMaterial({ color: c, roughness });
  return {
    color,
    five: { skin: token("skin-touma"), hair: token("hair-touma"), jersey: color.violet, shorts: color.violetDeep, pads: color.floor, shoes: color.violet },
    ball: ballGeometry(24),
    seam: seamGeometry(0.036),
    thinSeam: seamGeometry(0.018),
    box: new BoxGeometry(1, 1, 1),
    tube: new CylinderGeometry(1, 1, 1, 14, 1),
    sphere: new SphereGeometry(1, 18, 14),
    yellow: solid(color.ball, 0.5),
    ink: flat(color.ink),
    floor: flat(color.floor),
    lilac: flat(color.lilac),
    lilacDeep: flat(color.lilacDeep),
    violet: flat(color.violet),
    violetSolid: solid(color.violet, 0.5),
    whiteSolid: solid(color.floor, 0.45),
    figure: solid(new Color(1, 1, 1), 0.55),
    number: new MeshBasicMaterial({ map: numberTexture(`#${color.floor.getHexString()}`), transparent: true, depthWrite: false }),
  };
}
export type Kit = ReturnType<typeof build>;

let shared: Kit | null = null;
export const kit = (): Kit => (shared ??= build());
export function disposeKit() {
  if (!shared) return;
  shared.number.map?.dispose();
  Object.values(shared).forEach((item) => {
    if ("dispose" in item) item.dispose();
  });
  shared = null;
}

/* ---------- The ball ---------- */

/** One orientation for the whole site, so the ball keeps turning as it changes scene. */
export const ballSpin = new Quaternion().setFromAxisAngle(new Vector3(0.4, 0.8, 0.2).normalize(), 0.9);
const quarter = new Quaternion();
const axis = new Vector3(0.45, 0.35, -0.82).normalize();
export const turnBall = (angle: number) => ballSpin.premultiply(quarter.setFromAxisAngle(axis, angle)).normalize();

export function BallModel({ seams = "seam" }: { seams?: "seam" | "thinSeam" }) {
  const k = kit();
  return (
    <>
      <mesh geometry={k.ball} material={k.yellow} castShadow dispose={null} />
      <mesh geometry={k[seams]} material={k.ink} dispose={null} />
    </>
  );
}

const projected = new Vector3();
function report(slot: Slot, camera: PerspectiveCamera, at: Vector3, radius: number) {
  const depth = projected.copy(at).applyMatrix4(camera.matrixWorldInverse).z;
  projected.copy(at).project(camera);
  slot.ball.x = ((projected.x + 1) / 2) * slot.rect.width;
  slot.ball.y = ((1 - projected.y) / 2) * slot.rect.height;
  slot.ball.r = (camera.projectionMatrix.elements[5] * radius * slot.rect.height) / 2 / Math.max(0.1, -depth);
  slot.ball.view = [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w];
}

/** The scene's ball. `follow` moves it; it disappears while the page is passing it on. */
export function SceneBall({ radius, follow }: { radius: number; follow: (at: Vector3, slot: Slot) => void }) {
  const group = useRef<Group>(null);
  const camera = useCamera();
  const slot = useSlot();
  const travels = linked(slot);
  useScene(() => {
    const ball = group.current;
    if (!ball) return;
    follow(ball.position, slot);
    ball.quaternion.copy(ballSpin);
    ball.visible = !travels || (slot.leave <= 0 && slot.arrive >= 1);
    camera.updateMatrixWorld();
    report(slot, camera, ball.position, radius);
    // After the scene has aimed its camera. A child would otherwise go first, and a scene that
    // draws a single frame would leave the page a ball measured from the wrong place.
  }, 0.5);
  return (
    <group ref={group} scale={radius}>
      <BallModel />
    </group>
  );
}

/* ---------- Light and court ---------- */

export function Light({ from = [-6, 12, 5], size = 10, strength = 1.9 }: { from?: Vec3; size?: number; strength?: number }) {
  const { lite } = useSlot();
  const map = lite ? 512 : 1024;
  return (
    <>
      <hemisphereLight args={[kit().color.floor, kit().color.lilacDeep, 2.1]} />
      <directionalLight
        position={from as [number, number, number]}
        intensity={strength}
        castShadow
        shadow-mapSize={[map, map]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={5}
      >
        <orthographicCamera attach="shadow-camera" args={[-size, size, size, -size, 0.5, 40]} />
      </directionalLight>
    </>
  );
}

/** Violet-tinted shadows on whatever lies under the court. */
export function ShadowFloor({ size = 40, opacity = 0.2, y = 0.012 }: { size?: number; opacity?: number; y?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} receiveShadow renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <shadowMaterial color={kit().color.violet} opacity={opacity} transparent depthWrite={false} />
    </mesh>
  );
}

export function Slab({ x, z, w, d, y = 0, material }: {
  x: number; z: number; w: number; d: number; y?: number; material: "floor" | "lilac" | "lilacDeep" | "violet";
}) {
  const k = kit();
  return <mesh geometry={k.box} material={k[material]} position={[x, y - 0.02, z]} scale={[w, 0.04, d]} dispose={null} />;
}

const { halfLength: L, halfWidth: W, attackLine: A, netTop, netDepth, postOffset } = COURT;

export function CourtLines({ width = 0.1, material = "violet" }: { width?: number; material?: "violet" | "floor" }) {
  return (
    <>
      {[-W, W].map((z) => <Slab key={`s${z}`} x={0} z={z} w={2 * L + width} d={width} y={0.008} material={material} />)}
      {[-L, -A, 0, A, L].map((x) => <Slab key={`e${x}`} x={x} z={0} w={width} d={2 * W} y={0.008} material={material} />)}
    </>
  );
}

function meshLines(columns: number, rows: number) {
  const points: number[] = [];
  for (let i = 0; i <= columns; i++) {
    const z = -W + (2 * W * i) / columns;
    points.push(0, netTop - netDepth, z, 0, netTop, z);
  }
  for (let i = 1; i <= rows; i++) {
    const y = netTop - (netDepth * i) / rows;
    points.push(0, y, -W, 0, y, W);
  }
  return new Float32Array(points);
}

export function Net({ tone = "violet", opacity = 0.42, antennas = true, tape = 0.07 }: {
  tone?: "violet" | "floor"; opacity?: number; antennas?: boolean; tape?: number;
}) {
  const k = kit();
  const { lite } = useSlot();
  const lines = useMemo(() => meshLines(lite ? 45 : 90, lite ? 5 : 10), [lite]);
  const span = 2 * (W + postOffset);
  return (
    <>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[lines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={k.color[tone]} transparent opacity={opacity} />
      </lineSegments>
      <mesh geometry={k.box} material={k[tone]} position={[0, netTop - tape / 2, 0]} scale={[0.03, tape, span]} castShadow dispose={null} />
      <mesh geometry={k.box} material={k[tone]} position={[0, netTop - netDepth, 0]} scale={[0.02, 0.035, span]} dispose={null} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={k.tube} material={tone === "violet" ? k.violetSolid : k.whiteSolid} castShadow dispose={null}
            position={[0, (netTop + 0.1) / 2, side * (W + postOffset)]} scale={[0.055, netTop + 0.1, 0.055]}
          />
          {antennas
            ? Array.from({ length: 9 }, (_, i) => (
                <mesh
                  key={i} geometry={k.tube} material={i % 2 ? k.floor : k[tone]} dispose={null}
                  position={[-0.02, netTop - netDepth + 0.1 + i * 0.2, side * W]} scale={[0.016, 0.2, 0.016]}
                />
              ))
            : null}
        </group>
      ))}
    </>
  );
}

/* ---------- Dotted flights ---------- */

const dotMatrix = new Matrix4();
const dotAt = new Vector3();
const writeDots = (mesh: InstancedMesh, path: (out: Vector3, t: number) => unknown, count: number, size: number) => {
  for (let i = 0; i < count; i++) {
    path(dotAt, i / (count - 1));
    mesh.setMatrixAt(i, dotMatrix.makeScale(size, size, size).setPosition(dotAt));
  }
  mesh.instanceMatrix.needsUpdate = true;
};

/** A path drawn as round dots. `reveal` returns how much of it shows, 0 to 1. */
export function Dots({ path, count, size, tone = "ink", reveal }: {
  path: (out: Vector3, t: number) => unknown; count: number; size: number;
  tone?: "ink" | "violet" | "floor"; reveal?: (slot: Slot) => number;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const k = kit();
  useLayoutEffect(() => {
    if (mesh.current) writeDots(mesh.current, path, count, size);
  }, [path, count, size]);
  useScene((slot) => {
    if (mesh.current && reveal) mesh.current.count = Math.round(clamp(reveal(slot)) * count);
  });
  return <instancedMesh ref={mesh} args={[k.sphere, k[tone], count]} frustumCulled={false} />;
}

/* ---------- Players ---------- */

/** Draws figures. `five` is the one who wears the number. */
export function Team({ figures, five }: { figures: Figure[]; five?: Figure }) {
  const bones = useRef<InstancedMesh>(null);
  const joints = useRef<InstancedMesh>(null);
  const number = useRef<Mesh>(null);
  const [painted] = useState(() => ({ done: false }));
  const k = kit();
  useScene(() => {
    if (!bones.current || !joints.current) return;
    if (five && !painted.done) five.dress = k.five;
    drawFigures(figures, bones.current, joints.current, !painted.done);
    markPainted(painted);
    if (five && number.current) backOf(five, number.current.position, number.current.quaternion);
  });
  return (
    <>
      <instancedMesh ref={bones} args={[k.tube, k.figure, figures.length * BONES]} castShadow frustumCulled={false} />
      <instancedMesh ref={joints} args={[k.sphere, k.figure, figures.length * JOINTS]} castShadow frustumCulled={false} />
      {five ? (
        <mesh ref={number} material={k.number} dispose={null} renderOrder={3}>
          <planeGeometry args={[0.25, 0.25]} />
        </mesh>
      ) : null}
    </>
  );
}
const markPainted = (painted: { done: boolean }) => {
  painted.done = true;
};
