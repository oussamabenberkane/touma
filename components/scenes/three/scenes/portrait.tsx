"use client";

import { useEffect, useRef, useState } from "react";
import {
  CapsuleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoBlending, SphereGeometry, Vector3, type PerspectiveCamera,
} from "three";
import { BallModel, ballSpin, kit, smooth, turnBall, useCamera, useScene } from "../kit";
import type { Slot } from "../../store";

/** Seconds the ball takes to cross. */
const CROSSING = 1.1;
/** Metres of the player in the frame, which is 3 wide for 4 high. */
const TALL = 1.15;
const WIDE = TALL * 0.75;
const FOV = 20;
const DISTANCE = TALL / 2 / Math.tan((FOV * Math.PI) / 360);
/** Where the face is in the photo, from the left and from the top. The avatar's face goes there too. */
const FACE = [0.45, 0.2] as const;
const BALL = 0.1;

interface Avatar {
  root: Group;
  head: (out: Vector3) => Vector3;
  update: (dt: number) => void;
  dispose: () => void;
}

/** Stands in for the avatar until it exists. Same space: metres, feet at the origin. */
function placeholder(): Avatar {
  const root = new Group();
  const material = new MeshStandardMaterial({ color: kit().color.violet, roughness: 0.6 });
  const torso = new CapsuleGeometry(0.19, 0.42, 6, 18);
  const arm = new CapsuleGeometry(0.052, 0.52, 4, 10);
  const head = new SphereGeometry(0.11, 24, 18);
  const part = (geometry: CapsuleGeometry | SphereGeometry, x: number, y: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, 0);
    root.add(mesh);
  };
  part(torso, 0, 1.22);
  part(arm, -0.27, 1.17);
  part(arm, 0.27, 1.17);
  part(head, 0, 1.71);
  return {
    root,
    head: (out: Vector3) => out.set(0, 1.71, 0),
    update: () => {},
    dispose: () => [material, torso, arm, head].forEach((item) => item.dispose()),
  };
}

interface Frame {
  camera: PerspectiveCamera;
  player: Avatar;
  state: { p: number; face: Vector3 };
  cover: Mesh;
  ball: Group;
}

/** Moves the crossing on, frames the face and places the ball at the edge of the avatar. */
function draw(slot: Slot, dt: number, { camera, player, state, cover, ball }: Frame) {
  const goal = slot.el.dataset.to === "avatar" ? 1 : 0;
  const before = state.p;
  // The first frame waits for the canvas to be shown.
  if (slot.el.dataset.live === "true") {
    state.p = goal > state.p ? Math.min(goal, state.p + dt / CROSSING) : Math.max(goal, state.p - dt / CROSSING);
  }
  if (state.p !== goal) slot.wake = performance.now() + 200;

  player.update(dt);
  player.head(state.face);
  const x = state.face.x + (0.5 - FACE[0]) * WIDE;
  const y = state.face.y - (0.5 - FACE[1]) * TALL;
  camera.position.set(x, y, DISTANCE);
  camera.lookAt(x, y, 0);
  camera.fov = FOV;
  camera.aspect = 0.75;
  camera.clearViewOffset();
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  // The edge starts and ends just outside the frame, ball included.
  const edge = x - WIDE / 2 - BALL * 1.5 + smooth(state.p) * (WIDE + BALL * 3);
  cover.position.set(edge + 2, y, 0.6);
  ball.position.set(edge, y - 0.3 + Math.sin(state.p * Math.PI) * 0.35, 0.65);
  ball.visible = state.p > 0 && state.p < 1;
  if (state.p !== before) turnBall(dt * 6);
  ball.quaternion.copy(ballSpin);
}

/**
 * The yellow ball crosses the photo and leaves the avatar behind it. Left of the ball this draws the
 * avatar; right of it the canvas is cleared, so the photo underneath shows.
 */
export function PortraitScene() {
  const camera = useCamera();
  const [player] = useState(placeholder);
  const [eraser] = useState(
    // Black with no opacity and no blending writes empty pixels.
    () => new MeshBasicMaterial({ color: 0x000000, opacity: 0, blending: NoBlending, depthTest: false, depthWrite: false }),
  );
  const cover = useRef<Mesh>(null);
  const ball = useRef<Group>(null);
  const [state] = useState(() => ({ p: 0, face: new Vector3() }));
  useEffect(() => () => {
    player.dispose();
    eraser.dispose();
  }, [player, eraser]);

  useScene((slot, dt) => {
    if (cover.current && ball.current) draw(slot, dt, { camera, player, state, cover: cover.current, ball: ball.current });
  });

  return (
    <>
      <hemisphereLight args={[kit().color.floor, kit().color.lilacDeep, 2.1]} />
      <directionalLight position={[-2, 4, 3]} intensity={1.7} />
      <mesh position={[0, 1.3, -1]} material={kit().lilac} dispose={null}>
        <planeGeometry args={[5, 5]} />
      </mesh>
      <primitive object={player.root} />
      <mesh ref={cover} material={eraser} renderOrder={5} dispose={null}>
        <planeGeometry args={[4, 4]} />
      </mesh>
      <group ref={ball} scale={BALL} renderOrder={10}>
        <BallModel />
      </group>
    </>
  );
}
