import { useRef } from "react";
import type { Group, Vector3 } from "three";
import type { Shot } from "../../shots";
import type { Slot } from "../../store";
import { Dots, Light, SceneBall, aim, kit, smooth, span, useCamera, useScene } from "../kit";

const SHOT: Shot = { eye: [0, 0, 13], target: [0, 0, 0], focal: 1300, center: [330, 300], view: [640, 560] };
const ORBIT = 2.62;
/** A journey around the world, from low on the left to high on the right. */
const journey = (out: Vector3, t: number) => {
  const angle = t * 2.62;
  const c = Math.cos(angle) * ORBIT;
  const s = Math.sin(angle) * ORBIT;
  return out.set(-0.8 * c + 0.1 * s, -0.43 * c + 0.9 * s, 0.42 * c + 0.42 * s);
};
const way = (slot: Slot) => smooth(span(slot.scroll, 0.05, 0.9));

/** A world with volleyball seams. Drag to turn it; it names no country. */
export function AvailabilityScene() {
  const camera = useCamera();
  const world = useRef<Group>(null);
  const k = kit();
  useScene((slot) => {
    aim(camera, SHOT);
    world.current?.rotation.set(0.42 + slot.pitch * 0.8, 0.75 + slot.time * 0.12 + slot.spin, 0.12);
  });
  return (
    <>
      <Light from={[-5, 7, 8]} size={5} strength={1.7} />
      <group ref={world} scale={2.05}>
        <mesh geometry={k.ball} material={k.whiteSolid} receiveShadow dispose={null} />
        <mesh geometry={k.thinSeam} material={k.violet} dispose={null} />
      </group>
      <Dots path={journey} count={64} size={0.022} reveal={way} />
      <mesh geometry={k.sphere} material={k.violet} position={[-0.8 * ORBIT, -0.43 * ORBIT, 0.42 * ORBIT]} scale={0.1} dispose={null} />
      <SceneBall radius={0.34} follow={(at, slot) => journey(at, way(slot))} />
    </>
  );
}
