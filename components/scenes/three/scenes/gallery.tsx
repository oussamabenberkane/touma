import { useRef } from "react";
import type { Group } from "three";
import type { Shot } from "../../shots";
import {
  BallModel, Light, SceneBall, ShadowFloor, Slab, aim, kit, mix, smooth, useCamera, useScene, useSlot,
} from "../kit";

const TAPE: Shot = { eye: [-6, 2.35, -0.6], target: [0, 1.66, 0], focal: 1200, center: [400, 300], view: [800, 600] };
/** The tape of the net up close, the ball rolling along it. */
function TapeView() {
  const camera = useCamera();
  const k = kit();
  useScene((slot) => aim(camera, { ...TAPE, eye: [-6, 2.35, mix(-1.6, 0.7, slot.scroll)] }));
  return (
    <>
      <color attach="background" args={[k.color.lilac]} />
      <Light from={[-6, 8, 3]} size={5} />
      <mesh geometry={k.box} material={k.violetSolid} position={[0, 2.24, 0]} scale={[0.05, 0.26, 12]} receiveShadow dispose={null} />
      {Array.from({ length: 31 }, (_, i) => (
        <mesh key={`v${i}`} geometry={k.box} material={k.violetSolid} position={[0, 0.9, (i - 15) * 0.2]} scale={[0.014, 2.6, 0.014]} dispose={null} />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={`h${i}`} geometry={k.box} material={k.violetSolid} position={[0, 2 - i * 0.2, 0]} scale={[0.014, 0.014, 8]} dispose={null} />
      ))}
      <SceneBall radius={0.36} follow={(at, slot) => at.set(0, 2.73, mix(-1.05, 0.85, smooth(slot.scroll)))} />
    </>
  );
}

const CORNER: Shot = { eye: [2.6, 5.6, 6.6], target: [0, 0, 0.1], focal: 900, center: [400, 300], view: [800, 600] };
/** Where two lines meet. The ball rolls in and stays inside the court. */
function LinesView() {
  const camera = useCamera();
  const k = kit();
  useScene((slot) => aim(camera, CORNER, 0.12 * (1 - slot.scroll)));
  return (
    <>
      <color attach="background" args={[k.color.lilacDeep]} />
      <Light from={[-5, 9, -2]} size={6} />
      <Slab x={5.4} z={5.4} w={12} d={12} y={0} material="floor" />
      <Slab x={5.4} z={-0.6} w={12.3} d={0.3} y={0.01} material="violet" />
      <Slab x={-0.6} z={5.4} w={0.3} d={12.3} y={0.01} material="violet" />
      <ShadowFloor opacity={0.28} y={0.03} />
      <SceneBall radius={0.55} follow={(at, slot) => at.set(mix(2.6, 0.75, smooth(slot.scroll)), 0.56, mix(1.9, 0.9, smooth(slot.scroll)))} />
    </>
  );
}

const BIG: Shot = { eye: [0, 0, 14], target: [0, 0, 0], focal: 1400, center: [470, 390], view: [800, 600] };
/** The ball itself, close enough to see the stitching. Drag to turn it. */
function BallView() {
  const camera = useCamera();
  const ball = useRef<Group>(null);
  const k = kit();
  useScene((slot) => {
    aim(camera, BIG);
    ball.current?.rotation.set(0.5 + slot.pitch * 0.8 + slot.scroll * 0.3, 0.75 + slot.spin + slot.scroll * 0.9, 0.1);
  });
  return (
    <>
      <color attach="background" args={[k.color.violet]} />
      <Light from={[-6, 8, 9]} size={5} strength={2.1} />
      <group ref={ball} scale={3.25}><BallModel seams="thinSeam" /></group>
    </>
  );
}

export function GalleryScene() {
  const view = useSlot().variant % 3;
  return view === 0 ? <TapeView /> : view === 1 ? <LinesView /> : <BallView />;
}
